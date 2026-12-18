// Duel state and rules. Pure logic, no DOM: the renderer reads this, the AI
// plans against it, and the screenshot setups seed it into a rich mid-duel.
import { DECK, KEEPER_DECK, LANES, mulberry32, shuffled } from "./cards.js";

export const DIFFICULTY = {
  story: { label: "Story", keeperLife: 20, keeperEnergy: 2, blurb: "Learn the Accord. The Keeper plays gently." },
  adept: { label: "Adept", keeperLife: 22, keeperEnergy: 3, blurb: "The intended duel. Read the intent, counter the lane." },
  ruthless: { label: "Ruthless", keeperLife: 28, keeperEnergy: 3, blurb: "The Keeper holds nothing back. Chain or fall." },
};

export function newDuel({ difficulty = "adept", seed = (Math.random() * 1e9) | 0 } = {}) {
  const rng = mulberry32(seed);
  const d = DIFFICULTY[difficulty];
  const s = {
    screen: "title", difficulty, seed, rng,
    turn: 1, phase: "player", selected: -1, hoverLane: -1,
    player: side(24, shuffled(DECK, rng)), keeper: side(d.keeperLife, shuffled(KEEPER_DECK, rng)),
    lanes: LANES.map(() => ({ player: [], keeper: [], playerBonus: 0, keeperBonus: 0 })),
    intent: null, log: ["The Accord is struck. Win two lanes, wound the Keeper."],
    lastSuit: null, chain: 0, damageDealt: 0, cardsPlayed: 0, muted: false,
    banner: "", clash: null, winner: null,
  };
  draw(s.player, 5); draw(s.keeper, 5);
  s.player.energy = s.player.maxEnergy = 3;
  s.keeper.energy = s.keeper.maxEnergy = d.keeperEnergy;
  return s;
}
function side(life, deck) {
  return { life, maxLife: life, shield: 0, deck, hand: [], discard: [], energy: 3, maxEnergy: 3 };
}
export function draw(sideObj, n) {
  for (let i = 0; i < n; i++) {
    if (!sideObj.deck.length) { sideObj.deck = sideObj.discard.splice(0); }
    if (sideObj.deck.length && sideObj.hand.length < 8) sideObj.hand.push(sideObj.deck.pop());
  }
}
export function lanePower(s, lane, who) {
  const L = s.lanes[lane];
  return Math.max(0, L[who].reduce((sum, p) => sum + p.power, 0) + L[who + "Bonus"]);
}
export function lanesWon(s, who) {
  const foe = who === "player" ? "keeper" : "player";
  return s.lanes.filter((_, i) => lanePower(s, i, who) > lanePower(s, i, foe)).length;
}
// What a card would add if played to a lane right now: base + attunement + chain.
export function previewPower(s, card, lane, who = "player") {
  let p = card.power;
  if (LANES[lane].suit === card.suit) p += 2; // attunement
  if (who === "player" && s.lastSuit === card.suit) p += s.chain; // chain combo
  if (card.effect === "surge") p += card.amount;
  if (card.effect === "echo" && s.lastSuit === card.suit) p += card.amount;
  return p;
}
export function canPlay(s, card) {
  return s.phase === "player" && s.screen === "duel" && card.cost <= s.player.energy;
}
// Play hand[index] to a lane. Returns an event list the renderer animates.
export function playCard(s, who, index, lane) {
  const me = s[who], foe = who === "player" ? s.keeper : s.player;
  const card = me.hand[index];
  if (!card || card.cost > me.energy) return [];
  me.hand.splice(index, 1);
  me.energy -= card.cost;
  const power = previewPower(s, card, lane, who);
  s.lanes[lane][who].push({ card, power, fresh: true });
  const events = [{ kind: "play", who, lane, card, power }];
  if (who === "player") {
    s.chain = s.lastSuit === card.suit ? s.chain + 1 : 1;
    s.lastSuit = card.suit; s.cardsPlayed++;
    if (s.selected >= me.hand.length) s.selected = -1;
  }
  const foeLane = s.lanes[lane][who === "player" ? "keeperBonus" : "playerBonus"];
  switch (card.effect) {
    case "ward": me.shield += card.amount; events.push({ kind: "ward", who, amount: card.amount }); break;
    case "draw": draw(me, card.amount); events.push({ kind: "draw", who, amount: card.amount }); break;
    case "bloom": me.life = Math.min(me.maxLife, me.life + card.amount); events.push({ kind: "bloom", who, amount: card.amount }); break;
    case "pierce": events.push(damage(s, who === "player" ? "keeper" : "player", card.amount, "pierce")); break;
    case "sap": s.lanes[lane][who === "player" ? "keeperBonus" : "playerBonus"] = foeLane - card.amount;
      events.push({ kind: "sap", who, lane, amount: card.amount }); break;
    case "rally": s.lanes.forEach((L) => { L[who + "Bonus"] += card.amount; });
      events.push({ kind: "rally", who, amount: card.amount }); break;
  }
  s.log.unshift(`${who === "player" ? "You play" : "Keeper plays"} ${card.name} (${power}) → ${LANES[lane].title}.`);
  checkEnd(s);
  return events;
}
export function damage(s, who, amount, why) {
  const t = s[who];
  const blocked = Math.min(t.shield, amount);
  t.shield -= blocked;
  const dealt = amount - blocked;
  t.life -= dealt;
  if (who === "keeper") s.damageDealt += dealt;
  return { kind: "damage", who, amount: dealt, blocked, why };
}
// End of turn: lanes clash, the weaker side takes the difference in each lane.
export function clash(s) {
  const results = [];
  s.lanes.forEach((_, i) => {
    const p = lanePower(s, i, "player"), k = lanePower(s, i, "keeper");
    if (p > k) results.push({ lane: i, winner: "player", ...damage(s, "keeper", p - k, "clash") });
    else if (k > p) results.push({ lane: i, winner: "keeper", ...damage(s, "player", k - p, "clash") });
    else results.push({ lane: i, winner: null, amount: 0, blocked: 0 });
  });
  s.clash = results;
  const line = results.map((r) => r.winner ? `${LANES[r.lane].title} ${r.amount + r.blocked}` : `${LANES[r.lane].title} tied`).join(" · ");
  s.log.unshift(`Clash — ${line}.`);
  return results;
}
export function nextTurn(s) {
  s.turn++;
  s.lanes = LANES.map(() => ({ player: [], keeper: [], playerBonus: 0, keeperBonus: 0 }));
  s.lastSuit = null; s.chain = 0; s.selected = -1; s.clash = null;
  for (const who of ["player", "keeper"]) {
    const me = s[who];
    me.maxEnergy = Math.min(8, me.maxEnergy + 1);
    me.energy = me.maxEnergy;
    draw(me, 2);
  }
  s.phase = "player";
  checkEnd(s);
}
export function checkEnd(s) {
  if (s.keeper.life <= 0 && s.player.life > 0) { s.winner = "player"; s.screen = "win"; }
  else if (s.player.life <= 0) { s.winner = "keeper"; s.screen = "loss"; }
  return s.winner;
}
export function scoreLine(s) {
  return `Turn ${s.turn} · Lanes won ${lanesWon(s, "player")}–${lanesWon(s, "keeper")} · Damage dealt ${s.damageDealt}`;
}
