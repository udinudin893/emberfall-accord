// Emberfall Accord — entry point. Wires state, AI, rendering, input and the
// ember-particle backdrop together; every rule lives in state.js / ai.js.
import { sfx } from "./audio.js";
import { keeperTurn, planIntent } from "./ai.js";
import { bindKeys } from "./input.js";
import { render } from "./render.js";
import { setupShot } from "./shots.js";
import { canPlay, checkEnd, clash, newDuel, nextTurn, playCard } from "./state.js";

const app = document.getElementById("app");
const status = document.getElementById("status");
const params = new URLSearchParams(location.search);
let s = newDuel({ seed: Number(params.get("seed")) || undefined });
if (params.get("shot")) setupShot(s, params.get("shot"));
else planIntent(s);

function paint() {
  app.innerHTML = render(s);
  status.textContent = s.log[0] || "";
}
function announce(events) {
  for (const ev of events) {
    if (ev.kind === "play") sfx("play", s.muted);
    if (ev.kind === "damage" && ev.amount > 0) sfx("hurt", s.muted);
    if (ev.kind === "draw") sfx("draw", s.muted);
  }
  if (s.screen === "win") sfx("win", s.muted);
  if (s.screen === "loss") sfx("loss", s.muted);
}
const actions = {
  select(i) {
    if (s.screen !== "duel" || !s.player.hand[i]) return;
    s.selected = s.selected === i ? -1 : i;
    sfx("select", s.muted); paint();
  },
  deselect() { s.selected = -1; paint(); },
  playTo(lane) {
    if (s.selected < 0 || s.phase !== "player") return;
    const card = s.player.hand[s.selected];
    if (!card || !canPlay(s, card)) { s.banner = "Not enough energy ◆"; paint(); setTimeout(() => { s.banner = ""; paint(); }, 900); return; }
    const events = playCard(s, "player", s.selected, lane);
    s.selected = -1;
    announce(events); paint();
  },
  endTurn() {
    if (s.screen === "title") { actions.start(); return; }
    if (s.screen !== "duel" || s.phase !== "player") return;
    s.phase = "keeper"; s.selected = -1; s.banner = "VESS PLAYS…"; paint();
    setTimeout(() => {
      announce(keeperTurn(s));
      s.banner = "LANES CLASH!"; sfx("clash", s.muted); paint();
      setTimeout(() => {
        const results = clash(s);
        announce(results);
        checkEnd(s);
        if (s.screen === "duel") { nextTurn(s); planIntent(s); }
        s.banner = ""; paint(); announce([]);
      }, 850);
    }, 650);
  },
  start() {
    const difficulty = s.difficulty, muted = s.muted;
    s = newDuel({ difficulty });
    s.muted = muted; s.screen = "duel";
    planIntent(s); sfx("play", s.muted); paint();
  },
  restart() { if (s.screen === "duel") actions.start(); },
  mute() { s.muted = !s.muted; paint(); },
};
app.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const a = el.dataset.action;
  if (a === "card" && Number(el.dataset.index) >= 0) actions.select(Number(el.dataset.index));
  else if (a === "lane") actions.playTo(Number(el.dataset.lane));
  else if (a === "end") actions.endTurn();
  else if (a === "start") actions.start();
  else if (a === "restart") actions.restart();
  else if (a === "mute") actions.mute();
  else if (a === "title") { s.screen = "title"; paint(); }
  else if (a === "difficulty") { s.difficulty = el.dataset.diff; paint(); }
});
bindKeys(actions);

// Drifting embers over the table — canvas, seeded positions, no assets.
const cv = document.getElementById("embers"), cx = cv.getContext("2d");
let motes = [];
function sizeCanvas() {
  cv.width = innerWidth; cv.height = innerHeight;
  motes = Array.from({ length: 70 }, (_, i) => ({
    x: (i * 173) % cv.width, y: (i * 291) % cv.height,
    r: 1 + (i % 3), v: 0.15 + (i % 5) * 0.07, hue: [28, 192, 105][i % 3],
  }));
}
addEventListener("resize", sizeCanvas); sizeCanvas();
(function drift() {
  cx.clearRect(0, 0, cv.width, cv.height);
  for (const m of motes) {
    m.y -= m.v; m.x += Math.sin(m.y / 60) * 0.25;
    if (m.y < -4) { m.y = cv.height + 4; }
    cx.beginPath(); cx.arc(m.x, m.y, m.r, 0, 7);
    cx.fillStyle = `hsla(${m.hue} 90% 68% / .55)`; cx.fill();
  }
  requestAnimationFrame(drift);
})();
paint();
