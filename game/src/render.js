// Rendering: DOM cards with real text (crisp at thumbnail size), suit colour
// and shape on every card, life totals and lane scores always visible.
import { LANES, SUITS } from "./cards.js";
import { canPlay, lanePower, lanesWon, previewPower, scoreLine } from "./state.js";

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export function cardFace(card, { power = card.power, selected = false, playable = true, index = -1, small = false } = {}) {
  const s = SUITS[card.suit];
  return `<button class="card suit-${card.suit} ${selected ? "selected" : ""} ${playable ? "" : "dim"} ${small ? "small" : ""}"
    data-action="card" data-index="${index}" style="--suit:${s.colour};--deep:${s.deep}"
    aria-label="${esc(card.name)}, cost ${card.cost}, power ${power}. ${esc(card.text)}">
    <span class="cost" title="Energy cost">${card.cost}</span>
    <span class="glyph">${s.glyph}</span>
    <span class="art art-${card.art}"><i>${s.glyph}</i></span>
    <span class="cname">${esc(card.name)}</span>
    <span class="ctext">${esc(card.text)}</span>
    <span class="power" title="Power">${power}</span>
    <span class="suitname">${s.name}</span>
  </button>`;
}
function cardBack() {
  return `<div class="card back" aria-hidden="true"><span class="back-seal">✦</span></div>`;
}
function lifeBar(label, side, who) {
  const pct = Math.max(0, Math.min(100, (side.life / side.maxLife) * 100));
  return `<div class="life ${who}">
    <span class="who">${label}</span>
    <span class="bar"><i style="width:${pct}%"></i></span>
    <strong class="hp">♥ ${side.life}<small>/${side.maxLife}</small></strong>
    ${side.shield ? `<span class="shield">🛡 ${side.shield}</span>` : ""}
    <span class="energy" title="Energy">${"◆".repeat(side.energy)}<em>${"◇".repeat(Math.max(0, side.maxEnergy - side.energy))}</em> ${side.energy}/${side.maxEnergy}</span>
  </div>`;
}
function laneColumn(s, i) {
  const lane = LANES[i], suit = SUITS[lane.suit];
  const p = lanePower(s, i, "player"), k = lanePower(s, i, "keeper");
  const verdict = p > k ? "you lead" : k > p ? "Vess leads" : "tied";
  const sel = s.selected >= 0 ? s.player.hand[s.selected] : null;
  const preview = sel && canPlay(s, sel) ? previewPower(s, sel, i) : null;
  const stack = (who) => s.lanes[i][who].map((pl) =>
    cardFace(pl.card, { power: pl.power, small: true, playable: true })).join("") ||
    `<div class="empty-slot">${who === "keeper" ? "Vess has not committed" : "Play a card here"}</div>`;
  return `<section class="lane suit-${lane.suit} ${s.intent?.lane === i ? "intended" : ""}" data-action="lane" data-lane="${i}"
      style="--suit:${suit.colour}" aria-label="${lane.title}, you ${p}, Keeper ${k}">
    <header><span class="lane-glyph">${suit.glyph}</span> ${lane.title}
      ${s.intent?.lane === i ? `<span class="intent-tag">VESS INTENDS THIS LANE</span>` : ""}</header>
    <div class="stack keeper-stack">${stack("keeper")}</div>
    <div class="lane-score"><b class="ks">${k}</b><span>${verdict}${preview !== null ? ` · +${preview} if played` : ""}</span><b class="ps">${p}</b></div>
    <div class="stack player-stack">${stack("player")}</div>
    <footer>${lane.hint}</footer>
  </section>`;
}
export function renderTitle(s) {
  return `<div class="screen title-screen">
    <div class="title-cards">${["ember", "tide", "thorn"].map((k) =>
      `<div class="fan suit-${k}" style="--suit:${SUITS[k].colour}"><span>${SUITS[k].glyph}</span><b>${SUITS[k].name}</b></div>`).join("")}</div>
    <h1>EMBERFALL<br>ACCORD</h1>
    <p class="tagline">A three-lane card duel against Keeper Vess. Attune your suits,
    chain your plays, read her intent — and wound her through the lanes you win.</p>
    <div class="diff-row">${Object.entries({ story: "Story", adept: "Adept", ruthless: "Ruthless" }).map(([k, label]) =>
      `<button class="btn ${s.difficulty === k ? "chosen" : ""}" data-action="difficulty" data-diff="${k}">${label}</button>`).join("")}</div>
    <button class="btn big" data-action="start">⚔ &nbsp;Begin the duel</button>
    <div class="howto">
      <span><b>1</b> Pick a card (click or keys 1–8)</span>
      <span><b>2</b> Play it to a lane (click, or Q / W / E)</span>
      <span><b>3</b> Matching suit attunes +2 · same suit again chains +1, +2…</span>
      <span><b>4</b> End turn (Enter): Vess plays, lanes clash, the loser bleeds the difference</span>
    </div>
  </div>`;
}
export function renderDuel(s) {
  const hand = s.player.hand.map((card, i) => cardFace(card, {
    index: i, selected: s.selected === i, playable: canPlay(s, card),
    power: s.selected === i ? card.power : card.power,
  })).join("");
  const keeperHand = s.keeper.hand.map(() => cardBack()).join("");
  return `<div class="screen duel">
    <header class="topbar">
      <div class="brand">▲ EMBERFALL ACCORD</div>
      <div class="score">${scoreLine(s)}</div>
      <button class="btn tiny" data-action="mute">${s.muted ? "🔇 Sound off" : "🔊 Sound on"}</button>
      <button class="btn tiny" data-action="restart">↻ New duel</button>
    </header>
    <div class="keeper-row">
      ${lifeBar("KEEPER VESS", s.keeper, "keeper")}
      <div class="keeper-hand" aria-label="Keeper hand, ${s.keeper.hand.length} cards">${keeperHand}</div>
      <div class="deck-count">Deck ${s.keeper.deck.length}</div>
    </div>
    <div class="table">
      <div class="lanes">${[0, 1, 2].map((i) => laneColumn(s, i)).join("")}</div>
      <aside class="rail">
        <div class="intent"><h3>◉ VESS'S INTENT</h3><p>${esc(s.intent?.text || "She is watching your hand…")}</p></div>
        <div class="chain ${s.chain > 1 ? "hot" : ""}">Chain <b>×${Math.max(1, s.chain)}</b>${s.lastSuit ? ` · last suit ${SUITS[s.lastSuit].glyph} ${SUITS[s.lastSuit].name}` : ""}</div>
        <button class="btn big end" data-action="end" ${s.phase !== "player" ? "disabled" : ""}>End turn ⏎<small>Vess plays, then lanes clash</small></button>
        <div class="log"><h3>DUEL LOG</h3>${s.log.slice(0, 4).map((l) => `<p>${esc(l)}</p>`).join("")}</div>
      </aside>
    </div>
    <div class="player-row">
      ${lifeBar("YOU", s.player, "player")}
      <div class="deck-count">Deck ${s.player.deck.length} · Discard ${s.player.discard.length}</div>
    </div>
    <div class="hand" aria-label="Your hand">${hand || `<p class="no-cards">No cards — end the turn to draw.</p>`}</div>
    ${s.banner ? `<div class="banner">${esc(s.banner)}</div>` : ""}
  </div>`;
}
export function renderEnd(s) {
  const won = s.screen === "win";
  return `<div class="screen end-screen ${won ? "won" : "lost"}">
    <div class="end-seal">${won ? "✦" : "☾"}</div>
    <h1>${won ? "THE ACCORD IS YOURS" : "THE ACCORD BREAKS"}</h1>
    <p class="tagline">${won
      ? "Keeper Vess bows over the cooling table. Ember, tide and thorn sing in one chord — yours."
      : "Vess gathers the cards in silence. The lanes remember every chain you almost made."}</p>
    <div class="final-stats">
      <span>Your life <b>♥ ${Math.max(0, s.player.life)}</b></span>
      <span>Keeper life <b>♥ ${Math.max(0, s.keeper.life)}</b></span>
      <span>Turns <b>${s.turn}</b></span>
      <span>Damage dealt <b>${s.damageDealt}</b></span>
      <span>Cards played <b>${s.cardsPlayed}</b></span>
      <span>Lanes won <b>${lanesWon(s, "player")}–${lanesWon(s, "keeper")}</b></span>
    </div>
    <button class="btn big" data-action="start">⚔ &nbsp;Duel again</button>
    <button class="btn" data-action="title">Back to title</button>
  </div>`;
}
export function render(s) {
  if (s.screen === "title") return renderTitle(s);
  if (s.screen === "win" || s.screen === "loss") return renderEnd(s);
  return renderDuel(s);
}
