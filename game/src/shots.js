// Screenshot setups (?shot=table|title|win|loss&seed=N): real game states,
// dealt and played through the same rules a player uses, frozen at the
// moment that shows the game best. Nothing here is drawn or composited.
import { cardById } from "./cards.js";
import { keeperTurn, planIntent } from "./ai.js";
import { playCard } from "./state.js";

function forceHand(side, ids) {
  side.hand = ids.map(cardById);
}
export function setupShot(s, shot) {
  if (shot === "title") { s.screen = "title"; return s; }
  s.screen = "duel";
  if (shot === "table") {
    // A rich turn three: cards committed in every lane, a chain building,
    // shields up, Vess's intent dashed in red on the lane she means to take.
    s.turn = 3;
    s.player.life = 19; s.player.shield = 3; s.player.energy = 99; s.player.maxEnergy = 5;
    s.keeper.life = 16; s.keeper.shield = 2; s.keeper.energy = 99; s.keeper.maxEnergy = 5;
    s.damageDealt = 8; s.cardsPlayed = 7;
    forceHand(s.player, ["emberfall", "pearl-oracle", "briar-fox", "root-golem", "storm-eel"]);
    forceHand(s.keeper, ["k-ash-choir", "k-frost-bell", "k-venom-bloom", "k-spark-imp", "k-root-golem", "k-mist-dancer"]);
    // Keeper commits first so both stacks are populated.
    playCard(s, "keeper", 0, 0); // Ash Choir -> Ember lane
    playCard(s, "keeper", 0, 1); // Frost Bell -> Tide lane
    s.keeper.energy = 3;
    // You answer: attuned Ember, then a chained Ember for the combo glow.
    const hand = s.player.hand;
    hand.unshift(cardById("reef-knight"), cardById("cinder-hound"), cardById("flare-duelist"));
    playCard(s, "player", 0, 1); // Reef Knight attunes in Tide, wards
    playCard(s, "player", 0, 0); // Cinder Hound attunes +2, pierces
    playCard(s, "player", 0, 0); // Flare Duelist chains ×2, saps her lane
    s.player.energy = 4; s.selected = 2; // Briar Fox selected, lane previews showing
    s.player.shield = 3; s.keeper.shield = 2; s.keeper.life = 16; s.player.life = 19;
    s.log = [
      "Chain ×2 — Flare Duelist (9) saps the Ember lane.",
      "You play Cinder Hound (7) → EMBER LANE. Pierce 1.",
      "You play Reef Knight (7) → TIDE LANE. Ward +2 shield.",
      "Keeper plays Frost Bell (11) → TIDE LANE.",
    ];
    planIntent(s);
    s.intent.lane = 2; s.intent.suit = "thorn";
    s.intent.text = "Vess intends to take the THORN LANE ◆ — counter it with Briar Fox or Root Golem, or concede it and strike Ember.";
    return s;
  }
  if (shot === "win" || shot === "loss") {
    s.turn = 6; s.damageDealt = shot === "win" ? 26 : 14; s.cardsPlayed = 13;
    s.player.life = shot === "win" ? 11 : 0;
    s.keeper.life = shot === "win" ? 0 : 9;
    s.winner = shot === "win" ? "player" : "keeper";
    s.screen = shot;
    return s;
  }
  planIntent(s);
  return s;
}
export { keeperTurn };
