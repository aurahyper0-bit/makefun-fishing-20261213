// config.js — Amber Tide data: species, fishing spots, upgrades, day goals.
// Everything here is original to this game: invented local names for the
// fish of a sunset pier on the Lombok coast, priced for a small seaside shop.

export const W = 1280;
export const H = 720;
export const SCENE_W = 952;          // play scene; the rest is the log panel
export const SURFACE_Y = 332;        // waterline
export const DAY_SECONDS = 180;      // one sunset shift, in real seconds
export const DAY_GOALS = [220, 420, 700]; // coins to earn (by selling) per day

// rarity: 0 common, 1 uncommon, 2 rare, 3 legendary
export const RARITY = [
  { name: 'Common',    color: '#b8c7c9' },
  { name: 'Uncommon',  color: '#7fd08c' },
  { name: 'Rare',      color: '#6db7ff' },
  { name: 'Legendary', color: '#ffc857' },
];

// body: silhouette family drawn by render.js ('fish' | 'eel' | 'ray' | 'koi')
export const SPECIES = [
  { id: 'sardine',  name: 'Senja Sardine',     rarity: 0, body: 'fish', kg: [0.2, 0.8],  base: 9,   strength: 0.6, spots: [3, 2, 1], c1: '#cfd8dc', c2: '#7d99a8', stripe: '#f2b880' },
  { id: 'perch',    name: 'Praya Perch',       rarity: 0, body: 'fish', kg: [0.4, 1.4],  base: 14,  strength: 0.8, spots: [3, 3, 1], c1: '#e8b06a', c2: '#b96f35', stripe: '#7a4420' },
  { id: 'mackerel', name: 'Moonlit Mackerel',  rarity: 1, body: 'fish', kg: [0.6, 2.2],  base: 26,  strength: 1.1, spots: [2, 3, 3], c1: '#8fb7d9', c2: '#3d6e99', stripe: '#dceefc' },
  { id: 'snapper',  name: 'Rinjani Snapper',   rarity: 1, body: 'fish', kg: [0.8, 3.0],  base: 34,  strength: 1.2, spots: [1, 3, 2], c1: '#f08a6b', c2: '#c24e3a', stripe: '#ffd9a8' },
  { id: 'eel',      name: 'Glass Eel',         rarity: 1, body: 'eel',  kg: [0.3, 1.1],  base: 38,  strength: 0.9, spots: [2, 2, 2], c1: '#bfe8d8', c2: '#5da88f', stripe: '#eafff5' },
  { id: 'grouper',  name: 'Amber Grouper',     rarity: 2, body: 'fish', kg: [1.5, 5.0],  base: 72,  strength: 1.6, spots: [0, 3, 3], c1: '#d99a4e', c2: '#8a5426', stripe: '#5e3a1a' },
  { id: 'trevally', name: 'Crown Trevally',    rarity: 2, body: 'fish', kg: [1.2, 4.2],  base: 88,  strength: 1.8, spots: [0, 2, 3], c1: '#c9d4e8', c2: '#6d84ad', stripe: '#ffc857' },
  { id: 'skate',    name: 'Ember Skate',       rarity: 2, body: 'ray',  kg: [2.0, 6.0],  base: 96,  strength: 1.7, spots: [1, 2, 3], c1: '#a86a8a', c2: '#6e3d5c', stripe: '#ffb37a' },
  { id: 'koi',      name: 'Pearl Koi',         rarity: 3, body: 'koi',  kg: [0.9, 2.6],  base: 210, strength: 1.5, spots: [1, 1, 1], c1: '#fdf3e3', c2: '#f2b8c6', stripe: '#e4572e' },
  { id: 'mahi',     name: 'Golden Mahi',       rarity: 3, body: 'fish', kg: [2.5, 8.0],  base: 260, strength: 2.2, spots: [0, 1, 3], c1: '#ffe066', c2: '#2ea36b', stripe: '#1d7a52' },
];

// Where you stand on the pier. Farther/deeper water holds richer fish but
// they fight harder; A/D or a click on a sign moves you.
export const SPOTS = [
  { name: 'Shallows',  depth: 428, castMin: 430, castMax: 620, note: 'calm, quick bites' },
  { name: 'Coral Reef', depth: 512, castMin: 540, castMax: 780, note: 'snapper & grouper' },
  { name: 'Deep Drop', depth: 592, castMin: 660, castMax: 905, note: 'rare, hard fights' },
];

export const UPGRADES = [
  { id: 'rod',   name: 'Bamboo Rod+',  icon: '🎣', costs: [70, 150, 280],
    desc: ['reel faster, less tension', 'reel faster, less tension', 'reel faster, less tension'] },
  { id: 'line',  name: 'Silk Line+',   icon: '🧵', costs: [80, 170, 320],
    desc: ['rarer fish bite', 'rarer fish bite', 'rarer fish bite'] },
  { id: 'lure',  name: 'Glow Lure+',   icon: '✨', costs: [60, 130, 240],
    desc: ['quicker bites, wider hook window', 'quicker bites, wider window', 'quicker bites, wider window'] },
  { id: 'creel', name: 'Big Creel+',   icon: '🧺', costs: [50, 110, 200],
    desc: ['+3 fish before you must sell', '+3 fish capacity', '+3 fish capacity'] },
];

export const creelCapacity = (g) => 6 + g.upgrades.creel * 3;

// Deterministic little RNG so ?seed= runs and screenshots are reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
