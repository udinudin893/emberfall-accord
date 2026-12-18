// Synthesised sound: no audio files, just WebAudio oscillators. A soft pluck
// for a card landing, a low bell for the clash, a rising chord for victory.
let ctx = null;
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, t0, dur, type = "sine", gain = 0.12) {
  const a = ac(), o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, a.currentTime + t0);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + dur + 0.05);
}
export function sfx(name, muted) {
  if (muted) return;
  try {
    if (name === "play") { tone(520, 0, 0.18, "triangle"); tone(780, 0.05, 0.22, "sine", 0.08); }
    else if (name === "select") tone(660, 0, 0.1, "sine", 0.06);
    else if (name === "clash") { tone(98, 0, 0.7, "sine", 0.22); tone(147, 0.02, 0.6, "triangle", 0.14); }
    else if (name === "hurt") tone(180, 0, 0.35, "sawtooth", 0.07);
    else if (name === "win") [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.14, 0.6, "triangle", 0.13));
    else if (name === "loss") [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.18, 0.7, "sine", 0.12));
    else if (name === "draw") tone(880, 0, 0.12, "sine", 0.05);
  } catch { /* sound is decoration; never break the duel for it */ }
}
