// Keyboard play: 1–8 select a card, Q/W/E play it to a lane, Enter ends the
// turn, M mutes, R restarts. Mouse is handled by click delegation in main.js.
export function bindKeys(actions) {
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k >= "1" && k <= "8") actions.select(Number(k) - 1);
    else if (k === "q") actions.playTo(0);
    else if (k === "w") actions.playTo(1);
    else if (k === "e") actions.playTo(2);
    else if (k === "enter" || k === " ") { e.preventDefault(); actions.endTurn(); }
    else if (k === "m") actions.mute();
    else if (k === "r") actions.restart();
    else if (k === "escape") actions.deselect();
  });
}
