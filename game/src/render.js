// render.js — all of Amber Tide's drawing, on one 1280x720 canvas.
// A sunset side-view: sky and volcano above the waterline, a teal
// cross-section below it so you can watch the fish circle your bait and
// fight on the end of the line. The right-hand panel is the day's catch
// log; the shop opens over the scene. No images — every shape is code.

import { W, H, SCENE_W, SURFACE_Y, SPOTS, UPGRADES, RARITY, DAY_GOALS, DAY_SECONDS, creelCapacity } from './config.js';

export const UI = {
  shopBtn:  { x: 976, y: 596, w: 280, h: 46 },
  sellBtn:  { x: 150, y: 150, w: 560, h: 52 },
  closeBtn: { x: 612, y: 96, w: 44, h: 40 },
  upgradeRow: (i) => ({ x: 150, y: 224 + i * 82, w: 560, h: 70 }),
  spotSign: (i) => ({ x: 36 + i * 150, y: 640, w: 140, h: 52 }),
  bigBtn:   { x: 276, y: 512, w: 400, h: 62 },
};

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
export { inRect };

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function text(c, s, x, y, size, color = '#fff', align = 'left', weight = 'bold') {
  c.font = `${weight} ${size}px ${FONT}`;
  c.textAlign = align; c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(s, x, y);
}

function shadowText(c, s, x, y, size, color = '#fff', align = 'center') {
  c.save();
  c.shadowColor = 'rgba(20,10,40,.55)'; c.shadowBlur = 6; c.shadowOffsetY = 2;
  text(c, s, x, y, size, color, align);
  c.restore();
}

// --- the fish --------------------------------------------------------------
// One painter for every species: body family + palette + a size from its
// weight. `dir` flips it; `wob` wags the tail.
export function drawFish(c, sp, x, y, size, dir = 1, wob = 0, alpha = 1) {
  c.save();
  c.translate(x, y);
  c.scale(dir * size, size);
  c.globalAlpha = alpha;
  const wag = Math.sin(wob) * 0.16;

  if (sp.body === 'eel') {
    c.strokeStyle = sp.c2; c.lineWidth = 0.34; c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i <= 10; i++) {
      const px = 1.3 - i * 0.28, py = Math.sin(wob + i * 0.9) * 0.16;
      i === 0 ? c.moveTo(px, py) : c.lineTo(px, py);
    }
    c.stroke();
    c.strokeStyle = sp.c1; c.lineWidth = 0.18;
    c.beginPath();
    for (let i = 0; i <= 10; i++) {
      const px = 1.3 - i * 0.28, py = Math.sin(wob + i * 0.9) * 0.16 - 0.05;
      i === 0 ? c.moveTo(px, py) : c.lineTo(px, py);
    }
    c.stroke();
  } else if (sp.body === 'ray') {
    c.fillStyle = sp.c2;
    c.beginPath();
    c.moveTo(1.25, 0);
    c.quadraticCurveTo(0.2, -0.85 - wag, -1.15, -0.15);
    c.quadraticCurveTo(-0.2, 0.35, 1.25, 0);
    c.quadraticCurveTo(0.1, 0.75 + wag, -1.15, 0.2);
    c.closePath(); c.fill();
    c.fillStyle = sp.c1;
    c.beginPath(); c.ellipse(0.25, 0, 0.75, 0.3, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = sp.c2; c.lineWidth = 0.09; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-1.1, 0.05);
    c.quadraticCurveTo(-1.9, 0.3 + wag, -2.5, 0.55); c.stroke();
    c.fillStyle = sp.stripe;
    for (const [sx, sy] of [[0.5, -0.18], [0.05, 0.12], [-0.45, -0.1]]) {
      c.beginPath(); c.arc(sx, sy, 0.11, 0, Math.PI * 2); c.fill();
    }
  } else {
    const round = sp.body === 'koi';
    // tail
    c.fillStyle = sp.c2;
    c.beginPath();
    c.moveTo(-0.95, 0);
    c.lineTo(-1.65, -0.62 + wag * 1.6);
    c.quadraticCurveTo(-1.35, 0, -1.65, 0.62 + wag * 1.6);
    c.closePath(); c.fill();
    // dorsal fin
    c.beginPath();
    c.moveTo(-0.45, round ? -0.52 : -0.4);
    c.quadraticCurveTo(0.05, round ? -1.0 : -0.85, 0.55, round ? -0.5 : -0.38);
    c.quadraticCurveTo(0, -0.55, -0.45, round ? -0.52 : -0.4);
    c.fill();
    // body
    const grad = c.createLinearGradient(0, -0.6, 0, 0.6);
    grad.addColorStop(0, sp.c2); grad.addColorStop(0.45, sp.c1); grad.addColorStop(1, '#fff6e8');
    c.fillStyle = grad;
    c.beginPath();
    c.ellipse(0, 0, 1.18, round ? 0.62 : 0.47, 0, 0, Math.PI * 2);
    c.fill();
    // stripes / koi patches
    c.fillStyle = sp.stripe;
    if (round) {
      for (const [sx, sy, sr] of [[0.45, -0.22, 0.3], [-0.25, 0.18, 0.36], [-0.75, -0.25, 0.22]]) {
        c.beginPath(); c.ellipse(sx, sy, sr, sr * 0.62, 0.4, 0, Math.PI * 2); c.fill();
      }
    } else {
      c.globalAlpha = alpha * 0.75;
      for (const sx of [0.42, 0.02, -0.38]) {
        c.beginPath(); c.ellipse(sx, 0, 0.13, 0.42, 0.25, 0, Math.PI * 2); c.fill();
      }
      c.globalAlpha = alpha;
    }
    // pectoral fin
    c.fillStyle = sp.c2;
    c.beginPath();
    c.moveTo(0.32, 0.18);
    c.quadraticCurveTo(-0.05, 0.62 + wag, -0.42, 0.5);
    c.quadraticCurveTo(0.02, 0.3, 0.32, 0.18);
    c.fill();
    if (round) { // koi whiskers
      c.strokeStyle = '#e8d8c8'; c.lineWidth = 0.05;
      c.beginPath(); c.moveTo(1.12, 0.12); c.quadraticCurveTo(1.45, 0.3, 1.6, 0.18); c.stroke();
    }
  }
  // eye + mouth
  c.fillStyle = '#fff';
  c.beginPath(); c.arc(0.82, -0.14, 0.14, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#1c2430';
  c.beginPath(); c.arc(0.86, -0.14, 0.075, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(28,36,48,.7)'; c.lineWidth = 0.05;
  c.beginPath(); c.arc(1.08, 0.1, 0.12, 0.4, 2.2); c.stroke();
  c.restore();
}

const fishSize = (kg) => 26 + Math.min(46, kg * 11);

// --- scenery ---------------------------------------------------------------
function drawSky(c, g) {
  const dayK = 1 - g.timeLeft / DAY_SECONDS; // 0 fresh, 1 sunset done
  const grad = c.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, '#3b4a8f');
  grad.addColorStop(0.45, '#b45a8c');
  grad.addColorStop(0.78, '#f28c5a');
  grad.addColorStop(1, '#ffc46b');
  c.fillStyle = grad;
  c.fillRect(0, 0, SCENE_W, SURFACE_Y);

  // sun sinking toward the water
  const sunX = 700, sunY = 92 + dayK * 196;
  const glow = c.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,214,140,.95)');
  glow.addColorStop(0.25, 'rgba(255,170,90,.55)');
  glow.addColorStop(1, 'rgba(255,150,80,0)');
  c.fillStyle = glow;
  c.fillRect(sunX - 160, sunY - 160, 320, 320);
  c.fillStyle = '#ffe3a3';
  c.beginPath(); c.arc(sunX, sunY, 40, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff3cf';
  c.beginPath(); c.arc(sunX, sunY, 31, 0, Math.PI * 2); c.fill();

  // clouds drifting
  c.fillStyle = 'rgba(255,205,190,.75)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 230 + g.t * (6 + i * 2)) % (SCENE_W + 240)) - 120;
    const cy = 52 + (i % 3) * 44;
    for (const [ox, oy, r] of [[0, 0, 30], [34, 6, 22], [-36, 8, 20], [8, -12, 20]]) {
      c.beginPath(); c.ellipse(cx + ox, cy + oy, r * 1.5, r * 0.55, 0, 0, Math.PI * 2); c.fill();
    }
  }
  // birds
  c.strokeStyle = 'rgba(40,30,70,.8)'; c.lineWidth = 2.4; c.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const bx = 150 + i * 90 + Math.sin(g.t * 0.4 + i) * 18;
    const by = 84 + (i % 2) * 34 + Math.cos(g.t * 0.9 + i * 2) * 5;
    const flap = Math.sin(g.t * 7 + i * 1.7) * 5;
    c.beginPath();
    c.moveTo(bx - 13, by + flap); c.quadraticCurveTo(bx - 4, by - 5, bx, by);
    c.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    c.stroke();
  }
  // Rinjani-like volcano silhouette across the bay
  c.fillStyle = 'rgba(74,52,104,.88)';
  c.beginPath();
  c.moveTo(430, SURFACE_Y); c.lineTo(600, 168); c.lineTo(648, 150);
  c.lineTo(700, 178); c.lineTo(880, SURFACE_Y); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,225,220,.85)';
  c.beginPath();
  c.moveTo(618, 160); c.lineTo(648, 150); c.lineTo(676, 166);
  c.lineTo(656, 172); c.lineTo(640, 164); c.lineTo(626, 170); c.closePath(); c.fill();
  // far headland + tiny boat
  c.fillStyle = 'rgba(60,44,92,.9)';
  c.beginPath();
  c.moveTo(0, SURFACE_Y); c.quadraticCurveTo(120, 268, 300, SURFACE_Y); c.closePath(); c.fill();
  const boatX = 830 + Math.sin(g.t * 0.5) * 8, boatY = SURFACE_Y - 6 + Math.sin(g.t * 1.7) * 2;
  c.fillStyle = '#4a2f3f';
  c.beginPath();
  c.moveTo(boatX - 34, boatY); c.lineTo(boatX + 34, boatY);
  c.lineTo(boatX + 22, boatY + 11); c.lineTo(boatX - 22, boatY + 11); c.closePath(); c.fill();
  c.strokeStyle = '#4a2f3f'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(boatX, boatY); c.lineTo(boatX, boatY - 40); c.stroke();
  c.fillStyle = 'rgba(255,240,214,.95)';
  c.beginPath();
  c.moveTo(boatX + 3, boatY - 39); c.lineTo(boatX + 3, boatY - 4); c.lineTo(boatX + 28, boatY - 4);
  c.closePath(); c.fill();
}

function drawWater(c, g) {
  const grad = c.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, '#2e8fa3');
  grad.addColorStop(0.35, '#1d6d8c');
  grad.addColorStop(1, '#0d3d5c');
  c.fillStyle = grad;
  c.fillRect(0, SURFACE_Y, SCENE_W, H - SURFACE_Y);

  // sun glitter path
  c.fillStyle = 'rgba(255,196,107,.35)';
  for (let i = 0; i < 26; i++) {
    const y = SURFACE_Y + 8 + i * 13;
    const wdt = 26 + i * 5 + Math.sin(g.t * 2.4 + i * 1.9) * 16;
    c.fillRect(700 - wdt / 2, y, wdt, 3.4);
  }
  // light rays
  c.fillStyle = 'rgba(190,240,255,.07)';
  for (let i = 0; i < 5; i++) {
    const x = 180 + i * 170 + Math.sin(g.t * 0.6 + i) * 14;
    c.beginPath();
    c.moveTo(x, SURFACE_Y); c.lineTo(x + 54, SURFACE_Y);
    c.lineTo(x + 130, H); c.lineTo(x + 30, H); c.closePath(); c.fill();
  }
  // seabed, coral, seaweed
  c.fillStyle = '#0a2f47';
  c.beginPath();
  c.moveTo(0, H); c.lineTo(0, 678);
  for (let x = 0; x <= SCENE_W; x += 60) c.lineTo(x, 678 + Math.sin(x * 0.02) * 9);
  c.lineTo(SCENE_W, H); c.closePath(); c.fill();
  for (let i = 0; i < 9; i++) {
    const x = 70 + i * 104, base = 700 + Math.sin(x * 0.02) * 8;
    c.strokeStyle = i % 2 ? '#2f9e7e' : '#3fb98f'; c.lineWidth = 5; c.lineCap = 'round';
    for (let s = -1; s <= 1; s++) {
      c.beginPath(); c.moveTo(x + s * 9, base);
      c.quadraticCurveTo(x + s * 14 + Math.sin(g.t * 1.4 + i + s) * 7, base - 34,
        x + s * 10 + Math.sin(g.t * 1.8 + i * 2 + s) * 11, base - 62 - (i % 3) * 12);
      c.stroke();
    }
    if (i % 3 === 0) { // coral fan
      c.fillStyle = '#e2708a';
      for (let b = 0; b < 5; b++) {
        c.beginPath();
        c.ellipse(x + 34 + (b - 2) * 8, base - 8 - Math.abs(2 - b) * -4, 6, 15 - Math.abs(2 - b) * 3, (b - 2) * 0.35, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  // ambient little fish drifting by
  for (let i = 0; i < 6; i++) {
    const dir = i % 2 ? -1 : 1;
    const span = SCENE_W + 160;
    let x = (i * 173 + g.t * (16 + i * 3) * dir) % span;
    if (x < 0) x += span;
    x -= 80;
    const y = 420 + (i % 3) * 78 + Math.sin(g.t * 1.3 + i * 2.2) * 12;
    c.fillStyle = 'rgba(10,44,66,.5)';
    c.save(); c.translate(x, y); c.scale(dir, 1);
    c.beginPath(); c.ellipse(0, 0, 17, 6.5, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(-15, 0); c.lineTo(-26, -8); c.lineTo(-26, 8); c.closePath(); c.fill();
    c.restore();
  }
  // bubbles
  c.strokeStyle = 'rgba(220,250,255,.55)'; c.lineWidth = 1.4;
  for (let i = 0; i < 14; i++) {
    const x = 90 + ((i * 67) % 820);
    const y = H - ((g.t * (22 + i * 4) + i * 91) % 350);
    c.beginPath(); c.arc(x + Math.sin(g.t * 2 + i) * 4, y, 2 + (i % 3), 0, Math.PI * 2); c.stroke();
  }
  // surface waves
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.6; c.lineCap = 'round';
  c.beginPath();
  for (let x = 0; x <= SCENE_W; x += 14) {
    const y = SURFACE_Y + Math.sin(x * 0.045 + g.t * 3) * 2.6;
    x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
  }
  c.stroke();
}

function drawPierAndAngler(c, g) {
  const deckY = 322;
  // posts
  c.fillStyle = '#5a3d2b';
  for (const x of [26, 120, 214, 300]) c.fillRect(x, deckY, 15, 150);
  c.fillStyle = 'rgba(90,61,43,.45)';
  for (const x of [26, 120, 214, 300]) c.fillRect(x, SURFACE_Y + 26, 15, 130);
  // deck planks
  for (let i = 0; i < 8; i++) {
    c.fillStyle = i % 2 ? '#8a5a38' : '#96643e';
    c.fillRect(4 + i * 42, deckY - 12, 40, 13);
  }
  c.fillStyle = '#6e452a';
  c.fillRect(0, deckY + 1, 342, 7);
  // lantern string
  c.strokeStyle = 'rgba(60,35,25,.8)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(8, 196); c.quadraticCurveTo(150, 238, 320, 200); c.stroke();
  for (let i = 0; i < 6; i++) {
    const k = i / 5, x = 24 + k * 282;
    const y = 202 + Math.sin(k * Math.PI) * 22;
    const glow = c.createRadialGradient(x, y + 10, 2, x, y + 10, 30);
    glow.addColorStop(0, 'rgba(255,190,90,.8)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = glow; c.fillRect(x - 32, y - 22, 64, 64);
    c.fillStyle = i % 2 ? '#ff9d5c' : '#ffd166';
    rr(c, x - 7, y, 14, 19, 6); c.fill();
    c.fillStyle = '#7a3b2e'; c.fillRect(x - 7, y - 3, 14, 4);
  }
  c.fillStyle = '#5a3d2b';
  c.fillRect(10, 196, 8, 116); c.fillRect(312, 200, 8, 112);
  // creel basket on the deck, fish tails poking out as it fills
  c.fillStyle = '#b07a45';
  c.beginPath();
  c.moveTo(96, deckY - 12); c.lineTo(104, deckY - 46); c.lineTo(158, deckY - 46);
  c.lineTo(166, deckY - 12); c.closePath(); c.fill();
  c.strokeStyle = '#8a5a30'; c.lineWidth = 3;
  for (const yy of [-20, -30, -40]) {
    c.beginPath(); c.moveTo(100, deckY + yy); c.lineTo(162, deckY + yy); c.stroke();
  }
  g.creel.slice(0, 4).forEach((fish, i) => {
    drawFish(c, fish.sp, 116 + i * 13, deckY - 52, 15, i % 2 ? -1 : 1, g.t * 5 + i);
  });
  text(c, `${g.creel.length}/${creelCapacity(g)}`, 131, deckY - 66, 15, '#fff', 'center');

  // the angler
  const ax = 248, ay = deckY - 12; // feet
  const lean = g.phase === 'reeling' ? -0.1 - g.tension / 900
    : g.phase === 'charging' ? 0.08 + g.power * 0.1 : Math.sin(g.t * 1.6) * 0.02;
  c.save(); c.translate(ax, ay); c.rotate(lean);
  c.strokeStyle = '#33526b'; c.lineWidth = 11; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, -52); c.lineTo(-13, 0); c.stroke();
  c.beginPath(); c.moveTo(2, -52); c.lineTo(17, -2); c.stroke();
  c.fillStyle = '#e4572e'; // shirt
  rr(c, -15, -104, 32, 56, 12); c.fill();
  c.fillStyle = '#c94a28'; rr(c, -15, -66, 32, 10, 4); c.fill();
  c.fillStyle = '#f2b98a'; // head
  c.beginPath(); c.arc(4, -120, 15, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f4c95d'; // straw hat
  c.beginPath(); c.ellipse(4, -130, 27, 7, -0.06, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(4, -136, 15, 9, 0, Math.PI, Math.PI * 2); c.fill();
  c.fillStyle = '#1c2430';
  c.beginPath(); c.arc(12, -119, 2.2, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#f2b98a'; c.lineWidth = 9; // arms to the rod grip
  c.beginPath(); c.moveTo(10, -92); c.lineTo(40, -72); c.stroke();
  c.beginPath(); c.moveTo(8, -84); c.lineTo(30, -60); c.stroke();
  c.restore();

  // rod: grip at (288, 252), tip bends with power / tension
  const bend = g.phase === 'charging' ? g.power * 34
    : g.phase === 'reeling' ? 14 + g.tension * 0.55
    : g.phase === 'bite' ? 30 : 8;
  const grip = { x: 286, y: 254 };
  const tip = { x: 392 - bend * 0.5, y: 168 + bend * 0.85 };
  c.strokeStyle = '#6e452a'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(268, 268); c.lineTo(grip.x, grip.y); c.stroke();
  c.strokeStyle = '#a9743f'; c.lineWidth = 4;
  c.beginPath();
  c.moveTo(grip.x, grip.y);
  c.quadraticCurveTo(348, 196 + bend * 0.4, tip.x, tip.y);
  c.stroke();
  c.fillStyle = '#d9d9d9';
  c.beginPath(); c.arc(grip.x + 4, grip.y + 9, 8, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#8a8f98';
  c.beginPath(); c.arc(grip.x + 4, grip.y + 9, 3.4, 0, Math.PI * 2); c.fill();
  return tip;
}

function drawLineAndFish(c, g, tip) {
  // cast arc
  if (g.phase === 'casting' && g.castFrom && g.castTo) {
    const k = Math.min(1, g.castT);
    const x = g.castFrom.x + (g.castTo.x - g.castFrom.x) * k;
    const y = g.castFrom.y + (g.castTo.y - g.castFrom.y) * k - Math.sin(k * Math.PI) * 130;
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(tip.x, tip.y);
    c.quadraticCurveTo((tip.x + x) / 2, Math.min(tip.y, y) - 26, x, y); c.stroke();
    c.fillStyle = '#e4572e';
    c.beginPath(); c.arc(x, y, 7, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y - 3, 7, Math.PI, Math.PI * 2); c.fill();
    return;
  }
  if (!g.bobber) return;
  const b = g.bobber;
  const bobY = SURFACE_Y + Math.sin(g.t * 3.2) * 2.4 + (g.phase === 'bite' ? 7 : 0);
  const fish = (g.phase === 'reeling' || g.phase === 'bite') && g.shadow ? g.shadow : null;
  const bait = fish
    ? { x: fish.x + fish.dir * fishSize(g.hooked ? g.hooked.kg : 1) * 1.12, y: fish.y }
    : { x: b.x, y: b.baitY + Math.sin(g.t * 2) * 4 };

  // the line: rod tip -> bobber -> bait / fish mouth
  c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(tip.x, tip.y);
  const sag = g.phase === 'reeling' ? 4 : 34;
  c.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, bobY) + sag, b.x, bobY);
  c.stroke();
  c.strokeStyle = 'rgba(230,250,255,.85)'; c.lineWidth = 1.7;
  c.beginPath(); c.moveTo(b.x, bobY);
  c.quadraticCurveTo((b.x + bait.x) / 2 + 8, (bobY + bait.y) / 2, bait.x, bait.y);
  c.stroke();

  // ripples + bobber
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    const r = 12 + ((g.t * 22 + i * 17) % 34);
    c.globalAlpha = 0.55 - r / 80;
    c.beginPath(); c.ellipse(b.x, SURFACE_Y + 3, r, r * 0.26, 0, 0, Math.PI * 2); c.stroke();
  }
  c.globalAlpha = 1;
  c.fillStyle = '#e4572e';
  c.beginPath(); c.arc(b.x, bobY, 8, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff';
  c.beginPath(); c.arc(b.x, bobY - 1, 8, Math.PI, Math.PI * 2); c.fill();
  c.strokeStyle = '#7a3b2e'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(b.x, bobY - 8); c.lineTo(b.x, bobY - 17); c.stroke();

  // the fish itself: circling shadow while waiting, full colour once hooked
  if (g.shadow) {
    const s = g.shadow;
    if (g.phase === 'waiting' || g.phase === 'bite') {
      drawFish(c, s.sp, s.x, s.y, 34, s.dir, s.wob, 0.5);
      // bait worm
      c.strokeStyle = '#ffb37a'; c.lineWidth = 3.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(bait.x, bait.y - 6);
      c.quadraticCurveTo(bait.x + 6, bait.y + 2, bait.x - 2, bait.y + 9); c.stroke();
    } else if (g.phase === 'reeling' && g.hooked) {
      drawFish(c, s.sp, s.x, s.y, fishSize(g.hooked.kg), s.dir, s.wob, 1);
    }
  }
  if (g.phase === 'bite') {
    const pop = 1 + Math.sin(g.t * 18) * 0.12;
    c.save(); c.translate(b.x, bobY - 58); c.scale(pop, pop);
    c.fillStyle = '#ffd166';
    c.beginPath(); c.arc(0, 0, 24, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#b96f35'; c.lineWidth = 3; c.stroke();
    text(c, '!', 0, 1, 34, '#7a3b1e', 'center');
    c.restore();
  }
}

// --- HUD / panels ----------------------------------------------------------
function bar(c, x, y, w, h, k, fill, bg = 'rgba(10,20,40,.55)') {
  c.fillStyle = bg; rr(c, x, y, w, h, h / 2); c.fill();
  if (k > 0) {
    c.fillStyle = fill;
    rr(c, x + 2, y + 2, Math.max(h - 4, (w - 4) * Math.min(1, k)), h - 4, (h - 4) / 2);
    c.fill();
  }
}

function drawPanel(c, g) {
  const x = SCENE_W;
  const grad = c.createLinearGradient(x, 0, W, 0);
  grad.addColorStop(0, '#2b2340'); grad.addColorStop(1, '#1d1830');
  c.fillStyle = grad; c.fillRect(x, 0, W - x, H);
  c.fillStyle = '#f28c5a'; c.fillRect(x, 0, 4, H);

  text(c, 'AMBER TIDE', x + 24, 34, 25, '#ffd9a8');
  text(c, 'Lombok pier fishing', x + 24, 60, 14, '#cbb8d9', 'left', 'normal');

  // day + sunset clock
  const mins = Math.max(0, Math.ceil(g.timeLeft));
  const clock = `${(mins / 60) | 0}:${String(mins % 60).padStart(2, '0')}`;
  text(c, `Day ${g.day} of 3`, x + 24, 96, 19, '#fff');
  text(c, `☀ ${clock}`, W - 24, 96, 19, '#ffd166', 'right');
  bar(c, x + 24, 112, 280, 12, g.timeLeft / DAY_SECONDS, '#ffb35c');

  // coins, caught counter, goal
  c.fillStyle = 'rgba(255,255,255,.07)';
  rr(c, x + 20, 136, 288, 96, 14); c.fill();
  text(c, '🪙 Coins', x + 38, 160, 16, '#cbb8d9');
  text(c, `${g.coins}`, W - 38, 160, 24, '#ffd166', 'right');
  text(c, '🐟 Caught today', x + 38, 192, 16, '#cbb8d9');
  text(c, `${g.caughtToday}`, W - 38, 192, 24, '#7fd8e8', 'right');
  text(c, `Goal: earn ${DAY_GOALS[g.day - 1]}c  (${g.earnedToday}c)`, x + 38, 218, 14, '#e8ddf2', 'left', 'normal');
  bar(c, x + 24, 240, 280, 10, g.earnedToday / DAY_GOALS[g.day - 1], '#7fd08c');

  // today's catch log
  text(c, "TODAY'S CATCH LOG", x + 24, 282, 16, '#ffd9a8');
  text(c, `creel ${g.creel.length}/${creelCapacity(g)}`, W - 24, 282, 14, '#cbb8d9', 'right', 'normal');
  if (!g.log.length) {
    text(c, 'Nothing yet — cast a line!', x + 24, 314, 15, '#9d8fb5', 'left', 'normal');
    text(c, 'Rarer fish live in deeper water.', x + 24, 338, 14, '#9d8fb5', 'left', 'normal');
  }
  g.log.slice(0, 7).forEach((fish, i) => {
    const y = 312 + i * 37;
    c.fillStyle = i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.08)';
    rr(c, x + 18, y - 16, 292, 33, 9); c.fill();
    drawFish(c, fish.sp, x + 48, y, 15, 1, g.t * 4 + i);
    text(c, fish.sp.name, x + 78, y - 6, 15, '#fff');
    text(c, `${RARITY[fish.sp.rarity].name} · ${fish.kg.toFixed(1)} kg`, x + 78, y + 10, 12,
      RARITY[fish.sp.rarity].color, 'left', 'normal');
    text(c, `${fish.value}c`, W - 32, y, 16, '#ffd166', 'right');
  });

  // shop button
  const b = UI.shopBtn;
  c.fillStyle = g.creel.length >= creelCapacity(g) ? '#e4572e' : '#2e8fa3';
  rr(c, b.x, b.y, b.w, b.h, 13); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; rr(c, b.x, b.y, b.w, b.h, 13); c.stroke();
  text(c, `🛒  SHOP — sell & upgrade  [B]`, b.x + b.w / 2, b.y + b.h / 2, 17, '#fff', 'center');
  text(c, 'Hold SPACE / mouse: cast & reel · A/D: spot', x + 164, 666, 13.5, '#9d8fb5', 'center', 'normal');
  text(c, 'P pause · M sound · H help · R restart day', x + 164, 690, 13.5, '#9d8fb5', 'center', 'normal');
}

function drawSpotSigns(c, g) {
  SPOTS.forEach((spot, i) => {
    const r = UI.spotSign(i);
    c.fillStyle = i === g.spot ? 'rgba(255,209,102,.92)' : 'rgba(20,26,48,.62)';
    rr(c, r.x, r.y, r.w, r.h, 11); c.fill();
    if (i === g.spot) { c.strokeStyle = '#fff'; c.lineWidth = 2; rr(c, r.x, r.y, r.w, r.h, 11); c.stroke(); }
    text(c, spot.name, r.x + r.w / 2, r.y + 17, 16, i === g.spot ? '#5e3a1a' : '#fff', 'center');
    text(c, spot.note, r.x + r.w / 2, r.y + 37, 12, i === g.spot ? '#7a5426' : '#cbb8d9', 'center', 'normal');
  });
  text(c, '◀ A        spot        D ▶', 261, 626, 13, 'rgba(255,255,255,.85)', 'center');
}

function drawPrompts(c, g) {
  if (g.mode !== 'play') return;
  let prompt = '';
  if (g.phase === 'idle') prompt = 'Hold SPACE or mouse to charge your cast';
  else if (g.phase === 'charging') prompt = 'Release to cast — farther = rarer fish!';
  else if (g.phase === 'waiting') prompt = 'Wait for it… strike on the !';
  else if (g.phase === 'bite') prompt = 'STRIKE! Press SPACE / click!';
  else if (g.phase === 'reeling') prompt = g.surge > 0 ? 'SURGE! Let go!' : 'Hold to reel — watch the tension!';
  if (prompt) {
    c.fillStyle = 'rgba(20,16,44,.62)';
    const wdt = 520;
    rr(c, (SCENE_W - wdt) / 2, 18, wdt, 44, 22); c.fill();
    shadowText(c, prompt, SCENE_W / 2, 41, 20, g.phase === 'bite' ? '#ffd166' : '#fff');
  }
  if (g.messageT > 0 && g.message) {
    c.fillStyle = 'rgba(20,16,44,.66)';
    rr(c, SCENE_W / 2 - 300, 70, 600, 38, 19); c.fill();
    text(c, g.message, SCENE_W / 2, 90, 17, '#ffe9a8', 'center');
  }
  // cast power meter
  if (g.phase === 'charging') {
    const x = 330, y = 560, w = 420;
    text(c, 'CAST POWER', x + w / 2, y - 18, 15, '#fff', 'center');
    bar(c, x, y, w, 22, g.power, g.power > 0.82 ? '#ffd166' : '#7fd8e8', 'rgba(10,20,40,.7)');
    for (const k of [0.33, 0.66]) {
      c.fillStyle = 'rgba(255,255,255,.7)';
      c.fillRect(x + w * k, y + 3, 2, 16);
    }
  }
  // reel + tension meters
  if (g.phase === 'reeling' && g.hooked) {
    const x = 266, w = 420;
    text(c, `REELING IN — ${g.hooked.sp.name}`, x + w / 2, 528, 16, '#fff', 'center');
    bar(c, x, 542, w, 18, g.progress / 100, '#7fd08c', 'rgba(10,20,40,.7)');
    text(c, 'TENSION', x + w / 2, 578, 14, g.tension > 75 ? '#ff8a7a' : '#fff', 'center');
    const grad = c.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fd08c'); grad.addColorStop(0.6, '#ffd166'); grad.addColorStop(1, '#e4572e');
    bar(c, x, 590, w, 18, g.tension / 100, grad, 'rgba(10,20,40,.7)');
    if (g.tension > 78) shadowText(c, '⚠ LINE ABOUT TO SNAP ⚠', x + w / 2, 626, 17, '#ff8a7a');
  }
}

function drawCard(c, g) {
  if (g.phase !== 'card' || !g.card) return;
  const fish = g.card, r = RARITY[fish.sp.rarity];
  const pop = Math.min(1, (2.4 - g.cardT) * 4);
  c.save();
  c.translate(SCENE_W / 2, 300);
  c.scale(0.7 + pop * 0.3, 0.7 + pop * 0.3);
  c.fillStyle = 'rgba(24,20,48,.92)';
  rr(c, -220, -128, 440, 256, 22); c.fill();
  c.strokeStyle = r.color; c.lineWidth = 4; rr(c, -220, -128, 440, 256, 22); c.stroke();
  text(c, 'CAUGHT!', 0, -96, 26, '#ffd166', 'center');
  drawFish(c, fish.sp, 0, -18, fishSize(fish.kg) + 16, 1, g.t * 7);
  text(c, fish.sp.name, 0, 52, 28, '#fff', 'center');
  text(c, `${r.name} · ${fish.kg.toFixed(1)} kg · sells for ${fish.value}c`, 0, 88, 18, r.color, 'center');
  c.restore();
}

function drawShop(c, g) {
  c.fillStyle = 'rgba(14,12,34,.55)';
  c.fillRect(0, 0, SCENE_W, H);
  c.fillStyle = '#2b2340';
  rr(c, 120, 78, 620, 566, 24); c.fill();
  c.strokeStyle = '#f28c5a'; c.lineWidth = 3; rr(c, 120, 78, 620, 566, 24); c.stroke();
  text(c, '🛒  PIER SHOP', 152, 116, 30, '#ffd9a8');
  text(c, `🪙 ${g.coins}`, 596, 116, 24, '#ffd166', 'right');
  const cb = UI.closeBtn;
  c.fillStyle = 'rgba(255,255,255,.12)'; rr(c, cb.x, cb.y, cb.w, cb.h, 10); c.fill();
  text(c, '✕', cb.x + cb.w / 2, cb.y + cb.h / 2 + 1, 20, '#fff', 'center');

  const creelValue = g.creel.reduce((a, f) => a + f.value, 0);
  const sb = UI.sellBtn;
  c.fillStyle = g.creel.length ? '#2e9e6b' : 'rgba(255,255,255,.14)';
  rr(c, sb.x, sb.y, sb.w, sb.h, 14); c.fill();
  text(c, g.creel.length
    ? `Sell ${g.creel.length} fish in creel  →  +${creelValue} coins   [S]`
    : 'Creel is empty — go catch some fish!',
    sb.x + sb.w / 2, sb.y + sb.h / 2, 19, '#fff', 'center');

  UPGRADES.forEach((up, i) => {
    const r = UI.upgradeRow(i);
    const lvl = g.upgrades[up.id];
    const maxed = lvl >= 3;
    const cost = maxed ? null : up.costs[lvl];
    c.fillStyle = 'rgba(255,255,255,.07)';
    rr(c, r.x, r.y, r.w, r.h, 14); c.fill();
    text(c, `${up.icon} ${up.name}`, r.x + 20, r.y + 24, 20, '#fff');
    text(c, maxed ? 'Fully upgraded' : up.desc[lvl], r.x + 20, r.y + 50, 14, '#cbb8d9', 'left', 'normal');
    // level pips
    for (let p = 0; p < 3; p++) {
      c.fillStyle = p < lvl ? '#ffd166' : 'rgba(255,255,255,.22)';
      c.beginPath(); c.arc(r.x + 330 + p * 26, r.y + 35, 9, 0, Math.PI * 2); c.fill();
    }
    const bx = r.x + r.w - 132;
    c.fillStyle = maxed ? 'rgba(255,255,255,.14)' : g.coins >= cost ? '#f28c5a' : 'rgba(255,255,255,.18)';
    rr(c, bx, r.y + 14, 112, 42, 11); c.fill();
    text(c, maxed ? 'MAX' : `🪙 ${cost}  [${i + 1}]`, bx + 56, r.y + 36, 17,
      !maxed && g.coins < cost ? '#9d8fb5' : '#fff', 'center');
  });
  text(c, 'The sun waits while you shop.  B / Esc to go back fishing.',
    430, 624, 15, '#cbb8d9', 'center', 'normal');
}

function drawTitle(c, g) {
  c.fillStyle = 'rgba(20,14,44,.42)';
  c.fillRect(0, 0, SCENE_W, H);
  shadowText(c, 'AMBER TIDE', SCENE_W / 2, 128, 76, '#ffd9a8');
  shadowText(c, 'Lombok Pier Fishing', SCENE_W / 2, 182, 30, '#fff');
  const lines = [
    'Three sunset shifts on the pier. Catch fish, sell them,',
    'buy better gear — earn each day\'s goal before sunset.',
    '',
    'Hold SPACE / mouse to charge a cast, release to throw.',
    'Strike on the ! — then hold to reel, but ease off when tension spikes.',
    'A / D picks your spot: shallows, coral reef, or the deep drop.',
  ];
  c.fillStyle = 'rgba(20,16,44,.66)';
  rr(c, SCENE_W / 2 - 330, 222, 660, 218, 20); c.fill();
  lines.forEach((s, i) => text(c, s, SCENE_W / 2, 258 + i * 31, 18.5, '#f2e8ff', 'center', i < 2 ? 'bold' : 'normal'));
  const b = UI.bigBtn;
  const pulse = 1 + Math.sin(g.t * 4) * 0.02;
  c.save(); c.translate(b.x + b.w / 2, b.y + b.h / 2); c.scale(pulse, pulse);
  c.fillStyle = '#e4572e'; rr(c, -b.w / 2, -b.h / 2, b.w, b.h, 18); c.fill();
  c.strokeStyle = '#ffd166'; c.lineWidth = 3; rr(c, -b.w / 2, -b.h / 2, b.w, b.h, 18); c.stroke();
  text(c, '▶  START FISHING  (Enter)', 0, 1, 24, '#fff', 'center');
  c.restore();
}

function drawDayEnd(c, g) {
  const r = g.dayResult;
  if (!r) return;
  c.fillStyle = 'rgba(14,12,34,.58)';
  c.fillRect(0, 0, SCENE_W, H);
  c.fillStyle = '#2b2340';
  rr(c, 196, 96, 560, 470, 26); c.fill();
  c.strokeStyle = r.met ? '#ffd166' : '#8a7fa8'; c.lineWidth = 3;
  rr(c, 196, 96, 560, 470, 26); c.stroke();
  const title = r.won ? '🏆 PIER LEGEND!' : r.met ? `Day ${r.day} complete!` : `Day ${r.day} — goal missed`;
  text(c, title, SCENE_W / 2, 152, 38, r.met ? '#ffd166' : '#e8ddf2', 'center');
  for (let i = 0; i < 3; i++) {
    text(c, i < r.stars ? '★' : '☆', SCENE_W / 2 - 52 + i * 52, 208, 46,
      i < r.stars ? '#ffd166' : '#5a5178', 'center');
  }
  const rows = [
    ['Fish caught today', `${r.caught}`],
    ['Coins earned', `${r.earned}c  /  goal ${r.goal}c`],
    ['Coins in pocket', `${g.coins}c`],
    ['Biggest fish ever', `${r.bestKg.toFixed(1)} kg`],
    ['Score', `${g.score}`],
  ];
  rows.forEach(([k, v], i) => {
    const y = 268 + i * 42;
    text(c, k, 268, y, 19, '#cbb8d9');
    text(c, v, 684, y, 20, '#fff', 'right');
  });
  text(c, r.won ? 'Three sunsets, three goals met. The pier is yours.'
    : r.met ? 'The shopkeeper nods. Tomorrow, a bigger goal.'
    : 'Sell everything, upgrade, and try the day again.',
    SCENE_W / 2, 492, 16.5, '#e8ddf2', 'center', 'normal');
  const b = UI.bigBtn;
  c.fillStyle = '#e4572e'; rr(c, b.x, b.y + 8, b.w, b.h - 6, 17); c.fill();
  c.strokeStyle = '#ffd166'; c.lineWidth = 3; rr(c, b.x, b.y + 8, b.w, b.h - 6, 17); c.stroke();
  text(c, r.won ? '▶  PLAY AGAIN  (Enter)'
    : r.met ? `▶  DAY ${r.day + 1}  (Enter)` : '▶  RETRY THE DAY  (Enter)',
    b.x + b.w / 2, b.y + 8 + (b.h - 6) / 2, 23, '#fff', 'center');
}

function drawHelp(c) {
  c.fillStyle = 'rgba(14,12,34,.72)';
  c.fillRect(0, 0, SCENE_W, H);
  c.fillStyle = '#2b2340'; rr(c, 176, 110, 600, 470, 24); c.fill();
  c.strokeStyle = '#f28c5a'; c.lineWidth = 3; rr(c, 176, 110, 600, 470, 24); c.stroke();
  text(c, 'HOW TO FISH', SCENE_W / 2, 156, 32, '#ffd9a8', 'center');
  const lines = [
    'A / D or click a sign — choose shallows, reef or deep drop.',
    'Hold SPACE / mouse — charge the cast. Release to throw.',
    'A fish circles your bait. When the ! pops, strike fast!',
    'Hold to reel the fish in. Tension climbs while you hold —',
    'let go before the bar fills or the line snaps. Too much',
    'slack and it shakes free. Surges spike the tension!',
    'Fish fill your creel. Press B for the shop: sell the catch,',
    'buy a better rod, silk line, glow lure and a bigger creel.',
    'Earn the day\'s coin goal before sunset, three days running.',
    'P pause · M sound · R restart day · H close help',
  ];
  lines.forEach((s, i) => text(c, s, SCENE_W / 2, 206 + i * 36, 18, '#f2e8ff', 'center', 'normal'));
}

export function draw(c, g) {
  c.clearRect(0, 0, W, H);
  drawSky(c, g);
  drawWater(c, g);
  const tip = drawPierAndAngler(c, g);
  drawLineAndFish(c, g, tip);
  // particles + floaters
  for (const p of g.particles) {
    c.globalAlpha = 1 - p.t / p.life;
    c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
  for (const f of g.floaters) {
    c.globalAlpha = 1 - f.t / f.life;
    shadowText(c, f.text, f.x, f.y, 20, f.color);
  }
  c.globalAlpha = 1;

  if (g.mode === 'play') drawSpotSigns(c, g);
  drawPrompts(c, g);
  drawCard(c, g);
  drawPanel(c, g);
  if (g.mode === 'shop') drawShop(c, g);
  if (g.mode === 'title') drawTitle(c, g);
  if (g.mode === 'dayend') drawDayEnd(c, g);
  if (g.help) drawHelp(c);
  if (g.paused && g.mode === 'play') {
    c.fillStyle = 'rgba(14,12,34,.5)';
    c.fillRect(0, 0, SCENE_W, H);
    shadowText(c, '⏸ PAUSED', SCENE_W / 2, 330, 48, '#fff');
    shadowText(c, 'P to resume', SCENE_W / 2, 382, 20, '#e8ddf2');
  }
}
