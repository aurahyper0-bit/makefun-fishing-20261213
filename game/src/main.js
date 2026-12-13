// main.js — Amber Tide entry point: canvas setup, the frame loop, and all
// keyboard + mouse input. The rules live in game.js, the drawing in
// render.js, the data in config.js, the synthesized sound in audio.js.
//
// URL options: ?seed=N for a reproducible run, ?shot=title|reel|shop|results
// to freeze a known moment (used for the entry screenshots).

import { W, H, UPGRADES } from './config.js';
import { newGame, startDay, pressDown, pressUp, sellAll, buyUpgrade, update, applyShot } from './game.js';
import { draw, UI, inRect } from './render.js';
import { setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

let g = newGame(seed);
if (shot) applyShot(g, shot);

let held = false;       // SPACE or mouse currently held (cast / reel)
let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(g, dt, held);
  else g.t += dt; // frozen moment, living water
  draw(ctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function freshRun() {
  const keepMuted = isMuted();
  g = newGame(seed + ((Math.random() * 1e6) | 0));
  setMuted(keepMuted);
  startDay(g, 1);
}

function advance() {
  // Enter / big button on the title and day-end screens.
  if (g.mode === 'title') { startDay(g, 1); return; }
  if (g.mode !== 'dayend' || !g.dayResult) return;
  const r = g.dayResult;
  if (r.won) freshRun();
  else if (r.met) startDay(g, r.day + 1);
  else startDay(g, r.day); // retry: keep coins and gear, new sunset
}

function toggleShop(open) {
  if (open && g.mode === 'play' && (g.phase === 'idle' || g.phase === 'card')) {
    g.mode = 'shop'; g.card = null; g.phase = 'idle';
  } else if (!open && g.mode === 'shop') {
    g.mode = 'play';
  }
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
  if (e.repeat) return;

  if (k === 'm') { setMuted(!isMuted()); return; }
  if (k === 'h') { g.help = !g.help; return; }
  if (g.help && k !== 'escape') return;
  if (k === 'escape') { g.help = false; toggleShop(false); return; }
  if (k === 'enter') { advance(); return; }
  if (k === 'p' && g.mode === 'play') { g.paused = !g.paused; return; }
  if (g.paused) return;

  if (k === 'b') { g.mode === 'shop' ? toggleShop(false) : toggleShop(true); return; }
  if (g.mode === 'shop') {
    if (k === 's') sellAll(g);
    const n = Number(k);
    if (n >= 1 && n <= UPGRADES.length) buyUpgrade(g, n - 1);
    return;
  }
  if (g.mode !== 'play') return;
  if (k === 'r') { startDay(g, g.day); return; }
  if ((k === 'a' || k === 'arrowleft') && g.phase === 'idle') {
    g.spot = Math.max(0, g.spot - 1);
  } else if ((k === 'd' || k === 'arrowright') && g.phase === 'idle') {
    g.spot = Math.min(2, g.spot + 1);
  } else if (k === ' ') {
    held = true;
    pressDown(g);
  }
});

window.addEventListener('keyup', (e) => {
  if (e.key === ' ') {
    held = false;
    pressUp(g);
  }
});

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (W / r.width),
    y: (e.clientY - r.top) * (H / r.height),
  };
}

canvas.addEventListener('pointerdown', (e) => {
  const { x, y } = canvasPos(e);
  if (g.help) { g.help = false; return; }
  if (g.mode === 'title' || g.mode === 'dayend') {
    if (inRect(x, y, UI.bigBtn) || g.mode === 'title') advance();
    return;
  }
  if (g.mode === 'shop') {
    if (inRect(x, y, UI.closeBtn)) toggleShop(false);
    else if (inRect(x, y, UI.sellBtn)) sellAll(g);
    else {
      for (let i = 0; i < UPGRADES.length; i++) {
        if (inRect(x, y, UI.upgradeRow(i))) { buyUpgrade(g, i); break; }
      }
    }
    return;
  }
  if (g.mode !== 'play' || g.paused) return;
  if (inRect(x, y, UI.shopBtn)) { toggleShop(true); return; }
  for (let i = 0; i < 3; i++) {
    if (inRect(x, y, UI.spotSign(i)) && g.phase === 'idle') { g.spot = i; return; }
  }
  held = true;
  pressDown(g);
});

window.addEventListener('pointerup', () => {
  if (held) {
    held = false;
    pressUp(g);
  }
});

canvas.addEventListener('pointermove', (e) => {
  const { x, y } = canvasPos(e);
  const clickable =
    inRect(x, y, UI.shopBtn) || inRect(x, y, UI.bigBtn) ||
    (g.mode === 'shop' && (inRect(x, y, UI.sellBtn) || inRect(x, y, UI.closeBtn)));
  canvas.style.cursor = clickable ? 'pointer' : 'default';
});
