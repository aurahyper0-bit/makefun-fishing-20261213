// game.js — Amber Tide state machine. Pure logic, no drawing: main.js feeds
// it input and time, render.js reads the state it leaves behind.
//
// The loop: pick a spot on the pier (A/D), hold to charge the cast, release
// to throw, wait for the bite, strike in the window, then haul the fish in
// by holding to reel — but every hold winds the tension up, and a surging
// fish can snap the line. Landed fish fill the creel; sell them at the shop
// (B) and buy better gear. Earn the day's coin goal before the sun sets,
// three days running, to win.

import { SPECIES, SPOTS, UPGRADES, DAY_SECONDS, DAY_GOALS, creelCapacity, mulberry32 } from './config.js';
import { sfx } from './audio.js';

export function newGame(seed = 1) {
  return {
    rng: mulberry32(seed),
    mode: 'title',            // title | play | shop | dayend
    paused: false, help: false, t: 0,
    day: 1, timeLeft: DAY_SECONDS,
    coins: 0, earnedToday: 0, score: 0,
    caughtToday: 0, totalCaught: 0, bestKg: 0,
    creel: [], log: [],       // log: today's catches, newest first
    spot: 1, upgrades: { rod: 0, line: 0, lure: 0, creel: 0 },
    phase: 'idle',            // idle|charging|casting|waiting|bite|reeling|card
    power: 0, powerDir: 1,
    bobber: null, castT: 0, castFrom: null, castTo: null,
    biteIn: 0, biteWindow: 0, nibbles: 0,
    shadow: null,             // the fish circling the bait
    hooked: null, progress: 0, tension: 0, surge: 0, surgeIn: 0, slack: 0,
    card: null, cardT: 0, message: '', messageT: 0,
    particles: [], floaters: [], clickT: 0,
    dayResult: null,
  };
}

const rand = (g, a, b) => a + g.rng() * (b - a);

function say(g, text, secs = 2.6) { g.message = text; g.messageT = secs; }

function splash(g, x, y, n = 14, color = '#dff6ff') {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y, vx: rand(g, -70, 70), vy: rand(g, -190, -40),
      life: rand(g, 0.35, 0.8), t: 0, r: rand(g, 1.6, 3.6), color,
    });
  }
}

function floater(g, x, y, text, color = '#ffe9a8') {
  g.floaters.push({ x, y, text, color, t: 0, life: 1.6 });
}

// Pick the fish that will bite: spot weights, a bonus for a long cast into
// deep water, and the silk line quietly favouring the rarer species.
function pickSpecies(g, castX) {
  const depthBonus = Math.max(0, (castX - 620) / 300); // 0..~1 on a long cast
  let total = 0;
  const weights = SPECIES.map((sp) => {
    let w = sp.spots[g.spot];
    if (w > 0) {
      w *= 1 + sp.rarity * (0.55 * depthBonus + 0.35 * g.upgrades.line);
      if (sp.rarity === 3) w *= 0.55; // legends stay legends
    }
    total += w;
    return w;
  });
  let roll = g.rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

function makeCatch(g, sp) {
  const kg = Math.round(rand(g, sp.kg[0], sp.kg[1]) * 10) / 10;
  const mid = (sp.kg[0] + sp.kg[1]) / 2;
  const value = Math.max(3, Math.round(sp.base * (0.65 + 0.7 * (kg / mid))));
  return { sp, kg, value };
}

export function startDay(g, day) {
  g.day = day;
  g.timeLeft = DAY_SECONDS;
  g.earnedToday = 0;
  g.caughtToday = 0;
  g.log = [];
  g.phase = 'idle';
  g.bobber = null; g.hooked = null; g.shadow = null; g.card = null;
  g.mode = 'play';
  say(g, `Day ${day} — earn ${DAY_GOALS[day - 1]} coins before sunset!`, 3.4);
}

export function pressDown(g) {
  if (g.mode !== 'play' || g.paused) return;
  if (g.phase === 'idle') {
    if (g.creel.length >= creelCapacity(g)) {
      say(g, 'Creel is full! Press B to sell at the shop.');
      sfx.denied();
      return;
    }
    g.phase = 'charging';
    g.power = 0; g.powerDir = 1;
  } else if (g.phase === 'waiting') {
    // Struck too soon: the fish bolts.
    g.phase = 'idle'; g.bobber = null; g.shadow = null;
    say(g, 'Too soon — it bolted! Wait for the !');
    sfx.escape();
  } else if (g.phase === 'bite') {
    g.phase = 'reeling';
    g.progress = 6; g.tension = 34; g.slack = 0;
    g.surge = 0; g.surgeIn = rand(g, 1.1, 2.0);
    say(g, `Hooked! Hold to reel — ease off when tension spikes!`, 2.2);
    sfx.hook();
    splash(g, g.bobber.x, 332, 18);
  }
  // 'reeling' reads the held state directly in update()
}

export function pressUp(g) {
  if (g.mode !== 'play' || g.paused) return;
  if (g.phase !== 'charging') return;
  const spot = SPOTS[g.spot];
  const x = spot.castMin + g.power * (spot.castMax - spot.castMin);
  g.castFrom = { x: 338, y: 196 };       // rod tip
  g.castTo = { x, y: 332 };
  g.castT = 0;
  g.phase = 'casting';
  sfx.cast();
}

function landCast(g) {
  const spot = SPOTS[g.spot];
  g.bobber = { x: g.castTo.x, y: 332, baitY: spot.depth + rand(g, -18, 18) };
  g.phase = 'waiting';
  g.nibbles = 0;
  const lureCut = g.upgrades.lure * 0.45;
  g.biteIn = Math.max(0.9, rand(g, 1.8, 5.2) - lureCut - (g.spot === 0 ? 0.7 : 0));
  const sp = pickSpecies(g, g.bobber.x);
  g.shadow = {
    sp, x: g.bobber.x + (g.rng() < 0.5 ? -260 : 260),
    y: g.bobber.baitY + rand(g, -26, 26), dir: 1, wob: rand(g, 0, 6),
  };
  g.shadow.dir = g.shadow.x < g.bobber.x ? 1 : -1;
  sfx.plop();
  splash(g, g.bobber.x, 332, 12);
}

function landFish(g) {
  const c = g.hooked;
  g.creel.push(c);
  g.log.unshift(c);
  g.caughtToday += 1;
  g.totalCaught += 1;
  g.bestKg = Math.max(g.bestKg, c.kg);
  g.score += c.value * (1 + c.sp.rarity);
  g.card = c; g.cardT = 2.4; g.phase = 'card';
  g.hooked = null; g.bobber = null; g.shadow = null;
  sfx.caught(c.sp.rarity);
  splash(g, 352, 332, 26, '#ffe9a8');
  floater(g, 360, 250, `+${c.value}c in the creel`, '#ffe9a8');
}

function loseFish(g, why) {
  g.phase = 'idle';
  g.hooked = null; g.bobber = null; g.shadow = null;
  say(g, why, 3);
}

function endDay(g) {
  const goal = DAY_GOALS[g.day - 1];
  const met = g.earnedToday >= goal;
  const stars = !met ? 0 : g.earnedToday >= goal * 1.6 ? 3 : g.earnedToday >= goal * 1.25 ? 2 : 1;
  g.dayResult = {
    day: g.day, goal, earned: g.earnedToday, caught: g.caughtToday,
    met, stars, won: met && g.day === 3, bestKg: g.bestKg,
  };
  g.mode = 'dayend';
  g.phase = 'idle'; g.bobber = null; g.hooked = null; g.shadow = null;
  sfx.dayEnd(met);
}

export function sellAll(g) {
  if (!g.creel.length) { say(g, 'Creel is empty — catch something first!'); sfx.denied(); return 0; }
  const sum = g.creel.reduce((a, c) => a + c.value, 0);
  g.creel = [];
  g.coins += sum;
  g.earnedToday += sum;
  g.score += sum;
  sfx.coin();
  floater(g, 1120, 150, `+${sum} coins`, '#ffd166');
  say(g, `Sold the catch for ${sum} coins.`, 2.4);
  return sum;
}

export function buyUpgrade(g, index) {
  const up = UPGRADES[index];
  if (!up) return false;
  const lvl = g.upgrades[up.id];
  if (lvl >= 3) { say(g, `${up.name} is already maxed.`); sfx.denied(); return false; }
  const cost = up.costs[lvl];
  if (g.coins < cost) { say(g, `Need ${cost} coins for ${up.name}.`); sfx.denied(); return false; }
  g.coins -= cost;
  g.upgrades[up.id] = lvl + 1;
  sfx.buy();
  say(g, `${up.name} level ${lvl + 1}!`, 2.4);
  return true;
}

export function update(g, dt, held) {
  g.t += dt;
  if (g.messageT > 0) g.messageT -= dt;
  for (const p of g.particles) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
  }
  g.particles = g.particles.filter((p) => p.t < p.life);
  for (const f of g.floaters) { f.t += dt; f.y -= 34 * dt; }
  g.floaters = g.floaters.filter((f) => f.t < f.life);

  if (g.mode !== 'play' || g.paused) return;

  // The sun keeps moving (it only waits while you are in the shop, mode
  // 'shop'); a fight already hooked when it sets may still finish.
  g.timeLeft -= dt;
  if (g.timeLeft <= 0 && g.phase !== 'reeling' && g.phase !== 'bite') {
    g.timeLeft = 0;
    endDay(g);
    return;
  }

  switch (g.phase) {
    case 'charging': {
      g.power += g.powerDir * dt * 0.85;
      if (g.power >= 1) { g.power = 1; g.powerDir = -1; }
      if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
      break;
    }
    case 'casting': {
      g.castT += dt / 0.75;
      if (g.castT >= 1) landCast(g);
      break;
    }
    case 'waiting': {
      const s = g.shadow, b = g.bobber;
      if (s && b) {
        const tx = b.x - s.dir * 46, ty = b.baitY;
        s.x += Math.sign(tx - s.x) * Math.min(Math.abs(tx - s.x), 95 * dt);
        s.y += (ty - s.y) * Math.min(1, dt * 1.6);
        s.wob += dt * 6;
      }
      g.biteIn -= dt;
      if (g.biteIn < 0.9 && g.nibbles === 0) { g.nibbles = 1; sfx.nibble(); }
      if (g.biteIn <= 0) {
        g.phase = 'bite';
        g.biteWindow = 0.95 + g.upgrades.lure * 0.28;
        g.hooked = makeCatch(g, g.shadow.sp);
        sfx.bite();
        splash(g, g.bobber.x, 332, 10);
      }
      break;
    }
    case 'bite': {
      g.biteWindow -= dt;
      if (g.biteWindow <= 0) {
        g.hooked = null;
        loseFish(g, 'It slipped the hook… strike on the !');
        sfx.escape();
      }
      break;
    }
    case 'reeling': {
      const str = g.hooked.sp.strength;
      g.surgeIn -= dt;
      if (g.surgeIn <= 0 && g.surge <= 0) {
        g.surge = rand(g, 0.55, 0.85);
        g.surgeIn = rand(g, 1.3, 2.4);
        sfx.surge();
        say(g, 'It surges! Let go!', 1.1);
      }
      if (g.surge > 0) g.surge -= dt;
      if (held) {
        g.progress += dt * (25 + g.upgrades.rod * 4) / (0.75 + str * 0.4);
        g.tension += dt * (20 + str * 7 - g.upgrades.rod * 3 + (g.surge > 0 ? 30 : 0));
        g.slack = 0;
        g.clickT -= dt;
        if (g.clickT <= 0) { g.clickT = 0.14; sfx.click(); }
      } else {
        g.tension -= dt * 46;
        g.progress -= dt * 2.6;
        if (g.tension < 6) { g.slack += dt; } else g.slack = 0;
      }
      g.tension = Math.max(0, g.tension);
      g.progress = Math.max(0, g.progress);
      if (g.hooked && g.bobber) {
        // The fish is hauled toward the pier as progress climbs.
        const k = g.progress / 100;
        g.shadow.x = g.bobber.x + (368 - g.bobber.x) * k;
        g.shadow.y = g.bobber.baitY + (352 - g.bobber.baitY) * k * k;
        g.shadow.dir = -1;
        g.shadow.wob += dt * 14;
        if (g.rng() < dt * 6) splash(g, g.shadow.x, Math.min(340, g.shadow.y), 3);
      }
      if (g.tension >= 100) {
        sfx.snap();
        loseFish(g, 'Snap! The line broke — ease off in the red.');
      } else if (g.slack > 2.6) {
        sfx.escape();
        loseFish(g, 'Too much slack — it shook free.');
      } else if (g.progress >= 100) {
        landFish(g);
      }
      break;
    }
    case 'card': {
      g.cardT -= dt;
      if (g.cardT <= 0) { g.card = null; g.phase = 'idle'; }
      break;
    }
    default: break;
  }
}

// --- screenshot / demo states (?shot=…) -----------------------------------
// Fixed, readable moments for the dossier screenshots: the same state the
// renderer draws in play, just dealt a known hand.
export function applyShot(g, shot) {
  const mk = (id, kg) => {
    const sp = SPECIES.find((s) => s.id === id);
    const mid = (sp.kg[0] + sp.kg[1]) / 2;
    return { sp, kg, value: Math.max(3, Math.round(sp.base * (0.65 + 0.7 * (kg / mid)))) };
  };
  g.day = 2; g.timeLeft = 104; g.coins = 186; g.earnedToday = 268;
  g.caughtToday = 7; g.totalCaught = 15; g.score = 1240; g.bestKg = 3.4;
  g.upgrades = { rod: 1, line: 1, lure: 1, creel: 0 };
  g.log = [mk('snapper', 2.1), mk('mackerel', 1.4), mk('perch', 0.9),
           mk('eel', 0.7), mk('sardine', 0.5), mk('perch', 1.1), mk('sardine', 0.4)];
  g.creel = [mk('snapper', 2.1), mk('mackerel', 1.4), mk('perch', 0.9)];
  g.spot = 2;
  // A hooked Pearl Koi mid-fight: line taut, fish on the end of it.
  const koi = mk('koi', 1.9);
  g.bobber = { x: 742, y: 332, baitY: 566 };
  g.shadow = { sp: koi.sp, x: 560, y: 472, dir: -1, wob: 2 };
  g.hooked = koi; g.progress = 57; g.tension = 63; g.phase = 'reeling';

  if (shot === 'title') { g.mode = 'title'; }
  else if (shot === 'reel') { g.mode = 'play'; }
  else if (shot === 'shop') { g.mode = 'shop'; g.phase = 'idle'; g.hooked = null; }
  else if (shot === 'results') {
    g.mode = 'dayend'; g.phase = 'idle'; g.hooked = null;
    g.dayResult = { day: 3, goal: 700, earned: 846, caught: 11, met: true, stars: 3, won: true, bestKg: 4.6 };
    g.day = 3; g.caughtToday = 11; g.earnedToday = 846; g.coins = 512;
  }
  return g;
}
