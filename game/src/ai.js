// Keeper Vess, the opponent. Her intent is telegraphed before you commit:
// she names the lane she means to take, so every hand is a readable counter.
// She values attunement, defends lanes she is losing, and presses a lead.
import { LANES, SUITS } from "./cards.js";
import { lanePower, playCard, previewPower } from "./state.js";

export function planIntent(s) {
  // The lane where the Keeper is closest to flipping the result.
  let best = 0, bestScore = -Infinity;
  s.lanes.forEach((_, i) => {
    const gap = lanePower(s, i, "player") - lanePower(s, i, "keeper");
    const score = -Math.abs(gap - 3) + (gap > 0 ? 2 : 0);
    if (score > bestScore) { bestScore = score; best = i; }
  });
  const suit = LANES[best].suit;
  s.intent = {
    lane: best, suit,
    text: `Vess intends to take the ${LANES[best].title} ${SUITS[suit].glyph} — counter it or concede it and strike elsewhere.`,
  };
  return s.intent;
}
function valueMove(s, index, lane) {
  const card = s.keeper.hand[index];
  let v = previewPower(s, card, lane, "keeper") * 2 - card.cost;
  const gap = lanePower(s, lane, "player") - lanePower(s, lane, "keeper");
  if (gap > 0 && previewPower(s, card, lane, "keeper") > gap) v += 6; // flips the lane
  if (lane === s.intent?.lane) v += 3; // she honours her telegraph
  if (card.effect === "pierce") v += card.amount * 2;
  if (card.effect === "ward" && s.keeper.life < 10) v += 4;
  if (card.effect === "bloom" && s.keeper.life < 12) v += 4;
  if (card.effect === "draw") v += 2;
  return v;
}
// Plays her whole turn greedily, returning events for the renderer to pace out.
export function keeperTurn(s) {
  const events = [];
  let guard = 0;
  while (guard++ < 8) {
    let best = null;
    s.keeper.hand.forEach((card, index) => {
      if (card.cost > s.keeper.energy) return;
      for (let lane = 0; lane < 3; lane++) {
        const v = valueMove(s, index, lane);
        if (!best || v > best.v) best = { index, lane, v };
      }
    });
    if (!best || best.v <= 0) break;
    events.push(...playCard(s, "keeper", best.index, best.lane));
    if (s.screen !== "duel") break;
  }
  return events;
}
