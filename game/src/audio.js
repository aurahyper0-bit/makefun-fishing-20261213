// audio.js — every sound is synthesized with WebAudio: no files, no network.
// A soft plop for the bobber, a bright ding when a fish bites, reel clicks
// while you haul, a little arpeggio for a catch and coins for the shop.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, freq = 900, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.max(1, (c.sampleRate * dur) | 0);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

export const sfx = {
  cast()   { noise(0.35, 0.05, 1400); tone(520, 0.3, 'sine', 0.04, 180); },
  plop()   { tone(340, 0.16, 'sine', 0.14, 90); noise(0.12, 0.06, 700); },
  nibble() { tone(880, 0.07, 'triangle', 0.06); },
  bite()   { tone(1318, 0.12, 'triangle', 0.16); tone(1760, 0.18, 'triangle', 0.14, null, 0.09); },
  hook()   { noise(0.15, 0.09, 2000); tone(660, 0.12, 'square', 0.05, 990); },
  click()  { noise(0.03, 0.035, 2600); },
  surge()  { tone(196, 0.25, 'sawtooth', 0.06, 147); },
  caught(rarity = 0) {
    const base = [523, 587, 698, 880][rarity] || 523;
    [0, 4, 7, 12].forEach((s, i) =>
      tone(base * Math.pow(2, s / 12), 0.22, 'triangle', 0.13, null, i * 0.09));
    noise(0.3, 0.05, 900, 0.05);
  },
  escape() { tone(392, 0.35, 'sine', 0.1, 147); noise(0.25, 0.05, 600); },
  snap()   { noise(0.08, 0.16, 3200); tone(220, 0.3, 'sawtooth', 0.07, 82); },
  coin()   { tone(1568, 0.09, 'square', 0.05); tone(2093, 0.16, 'square', 0.05, null, 0.07); },
  buy()    { tone(784, 0.1, 'triangle', 0.12); tone(1175, 0.18, 'triangle', 0.12, null, 0.08); },
  denied() { tone(185, 0.18, 'square', 0.06); },
  dayEnd(win) {
    const notes = win ? [523, 659, 784, 1047] : [392, 330, 262];
    notes.forEach((f, i) => tone(f, 0.35, 'triangle', 0.13, null, i * 0.16));
  },
};
