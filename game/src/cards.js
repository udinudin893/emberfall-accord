// The Accord deck: three suits told apart by colour AND shape, never text alone.
// Ember is a triangle, Tide is a circle, Thorn is a diamond. Every card carries a
// cost (the orb, top-left), a power (the big number) and one readable effect.
export const SUITS = {
  ember: { name: "Ember", glyph: "▲", colour: "#ff7a3c", deep: "#7a2c10", lane: 0 },
  tide: { name: "Tide", glyph: "●", colour: "#37c8e8", deep: "#0d4a63", lane: 1 },
  thorn: { name: "Thorn", glyph: "◆", colour: "#7ee06a", deep: "#2c5c1e", lane: 2 },
};
export const LANES = [
  { suit: "ember", title: "EMBER LANE", hint: "▲ cards attune here: +2 power" },
  { suit: "tide", title: "TIDE LANE", hint: "● cards attune here: +2 power" },
  { suit: "thorn", title: "THORN LANE", hint: "◆ cards attune here: +2 power" },
];
// effect kinds: surge (+power now), ward (shield), draw, sap (weaken foe lane),
// bloom (heal), pierce (direct damage), echo (repeat last suit bonus), rally (all lanes +1)
const C = (id, name, suit, cost, power, effect, amount, text, art) =>
  ({ id, name, suit, cost, power, effect, amount, text, art });
export const DECK = [
  C("spark-imp", "Spark Imp", "ember", 1, 3, "surge", 1, "Surge: +1 power.", "imp"),
  C("cinder-hound", "Cinder Hound", "ember", 2, 5, "pierce", 1, "Pierce: 1 direct damage.", "hound"),
  C("ash-choir", "Ash Choir", "ember", 2, 4, "rally", 1, "Rally: every lane +1.", "choir"),
  C("magma-warden", "Magma Warden", "ember", 3, 7, "ward", 3, "Ward: gain 3 shield.", "warden"),
  C("flare-duelist", "Flare Duelist", "ember", 3, 6, "sap", 2, "Sap: foe lane −2.", "duelist"),
  C("pyre-saint", "Pyre Saint", "ember", 4, 9, "bloom", 2, "Bloom: heal 2.", "saint"),
  C("emberfall", "Emberfall", "ember", 5, 12, "pierce", 3, "Pierce: 3 direct damage.", "fall"),
  C("kindle-sprite", "Kindle Sprite", "ember", 1, 2, "draw", 1, "Draw 1 card.", "sprite"),
  C("tide-caller", "Tide Caller", "tide", 1, 3, "draw", 1, "Draw 1 card.", "caller"),
  C("reef-knight", "Reef Knight", "tide", 2, 5, "ward", 2, "Ward: gain 2 shield.", "knight"),
  C("undertow", "Undertow", "tide", 2, 4, "sap", 3, "Sap: foe lane −3.", "tow"),
  C("pearl-oracle", "Pearl Oracle", "tide", 3, 5, "draw", 2, "Draw 2 cards.", "oracle"),
  C("storm-eel", "Storm Eel", "tide", 3, 7, "surge", 2, "Surge: +2 power.", "eel"),
  C("abyss-leviathan", "Abyss Leviathan", "tide", 5, 12, "sap", 2, "Sap: foe lane −2.", "leviathan"),
  C("mist-dancer", "Mist Dancer", "tide", 2, 4, "echo", 2, "Echo: +2 if chained.", "dancer"),
  C("frost-bell", "Frost Bell", "tide", 4, 8, "ward", 4, "Ward: gain 4 shield.", "bell"),
  C("briar-fox", "Briar Fox", "thorn", 1, 3, "echo", 2, "Echo: +2 if chained.", "fox"),
  C("root-golem", "Root Golem", "thorn", 3, 8, "ward", 2, "Ward: gain 2 shield.", "golem"),
  C("venom-bloom", "Venom Bloom", "thorn", 2, 4, "pierce", 2, "Pierce: 2 direct damage.", "venom"),
  C("thorn-archer", "Thorn Archer", "thorn", 2, 5, "sap", 1, "Sap: foe lane −1.", "archer"),
  C("elder-oak", "Elder Oak", "thorn", 4, 9, "bloom", 3, "Bloom: heal 3.", "oak"),
  C("spore-herald", "Spore Herald", "thorn", 1, 2, "rally", 1, "Rally: every lane +1.", "herald"),
  C("night-garden", "Night Garden", "thorn", 5, 11, "bloom", 4, "Bloom: heal 4.", "garden"),
  C("glass-mantis", "Glass Mantis", "thorn", 3, 7, "surge", 1, "Surge: +1 power.", "mantis"),
];
// The Keeper's deck leans heavier: fewer tricks, bigger bodies, same three suits.
export const KEEPER_DECK = DECK.map((c) => ({ ...c, id: "k-" + c.id, power: c.power + (c.cost >= 4 ? 1 : 0) }));
export function cardById(id) {
  return DECK.find((c) => c.id === id) || KEEPER_DECK.find((c) => c.id === id);
}
// Deterministic shuffle so a seeded screenshot and a replayed duel agree.
export function shuffled(deck, rng) {
  const a = deck.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
