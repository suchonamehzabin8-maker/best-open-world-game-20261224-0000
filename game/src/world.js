// world.js — grows the island of Lanternmere from the seed: elevation,
// biomes, roads and bridges, then plants its forests and raises its
// buildings. Pure data out; render.js paints it, main.js walks on it.

import { TILE, WORLD_W, WORLD_H, PLACES, LANTERNS } from './config.js';
import { fbm, hash2, clamp, lerp } from './random.js';

export const BIOME = {
  DEEP: 0, WATER: 1, SHALLOW: 2, SAND: 3, GRASS: 4, MEADOW: 5,
  FOREST: 6, PINE: 7, DESERT: 8, ROCK: 9, SNOW: 10, SWAMP: 11,
  FIELD_GOLD: 12, FIELD_GREEN: 13, PLOWED: 14, PLAZA: 15,
};
export const BIOME_NAME = ['deep', 'water', 'shallow', 'sand', 'grass', 'meadow',
  'forest', 'pine', 'desert', 'rock', 'snow', 'swamp', 'fieldGold', 'fieldGreen', 'plowed', 'plaza'];

// Roads are polylines in tile space. They are the vale's route choices:
// quick and safe on the road, or slow and shard-rich off it.
const ROADS = [
  [[88, 118], [96, 111], [105, 103], [116, 94], [128, 80], [136, 68], [141, 64]], // village -> windmill -> Thornkeep
  [[88, 118], [80, 128], [72, 136], [70, 139]],                                     // village -> harbor
  [[70, 139], [62, 141], [57, 137]],                                                // harbor -> lighthouse
  [[88, 118], [84, 104], [78, 88], [72, 70], [69, 56], [66, 49]],                   // village -> Whisperpine Stones
  [[66, 49], [80, 44], [97, 43], [114, 46], [128, 52], [141, 57]],                  // stones -> ruins -> Thornkeep
  [[88, 118], [100, 122], [114, 127], [126, 124], [136, 120], [152, 119]],          // village -> farm -> Mirror Lake bridge
  [[152, 119], [152, 132], [152, 143], [149, 147]],                                 // lake -> Frogmother Fen
  [[141, 57], [156, 66], [172, 78], [188, 88], [199, 93]],                          // Thornkeep -> Amber Oasis
  [[199, 93], [208, 104], [219, 117], [228, 126]],                                  // oasis -> Amber Wastes
  [[141, 57], [152, 50], [162, 52], [168, 46], [173, 45]],                          // Thornkeep -> Pale Crown switchback
  [[88, 118], [76, 108], [64, 96], [57, 83]],                                       // village -> Grandmother Oak
  [[57, 83], [48, 92], [40, 100], [36, 104]],                                       // oak -> Smuggler's Cove
  [[105, 103], [114, 114], [114, 127]],                                             // windmill -> farm
  [[128, 80], [124, 82], [114, 90], [105, 103]],                                    // Firefly Hollow loop
];

const PEAKS = [
  { x: 179, y: 37, h: 0.62, r: 27 },   // the Pale Crown
  { x: 141, y: 57, h: 0.24, r: 21 },   // Thornkeep hill
  { x: 105, y: 103, h: 0.13, r: 15 },  // windmill hill
  { x: 62, y: 66, h: 0.20, r: 24 },    // western hills
  { x: 97, y: 40, h: 0.16, r: 18 },    // ruins ridge
  { x: 222, y: 128, h: 0.18, r: 20 },  // desert mesa
];

// Flat building ground: blend elevation toward a target near each place
// so villages sit level and harbors meet the water.
const FLATTENS = [
  { x: 88, y: 118, r: 13, e: 0.50 }, { x: 70, y: 139, r: 8, e: 0.27 },
  { x: 52, y: 139, r: 7, e: 0.34 }, { x: 141, y: 57, r: 11, e: 0.72 },
  { x: 114, y: 127, r: 12, e: 0.48 }, { x: 199, y: 93, r: 9, e: 0.34 },
  { x: 152, y: 151, r: 10, e: 0.26 }, { x: 66, y: 49, r: 8, e: 0.58 },
  { x: 97, y: 43, r: 9, e: 0.60 }, { x: 105, y: 103, r: 7, e: 0.58 },
  { x: 173, y: 45, r: 6, e: 0.92 },
];

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

function roadDistance(x, y) {
  let best = 1e9;
  for (const line of ROADS) {
    for (let i = 0; i < line.length - 1; i++) {
      const d = distToSegment(x, y, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]);
      if (d < best) best = d;
    }
  }
  return best;
}

function elevationAt(x, y) {
  const dx = (x - 130) / 122, dy = (y - 95) / 86;
  const d = Math.sqrt(dx * dx + dy * dy);
  let e = 0.55 * (1 - Math.pow(d, 2.4)) + 0.10;
  e += (fbm(x, y, 34, 4, 11) - 0.5) * 0.20;
  e += (fbm(x, y, 9, 3, 23) - 0.5) * 0.05;
  for (const p of PEAKS) {
    const pd = Math.hypot(x - p.x, y - p.y) / p.r;
    if (pd < 1.6) e += p.h * Math.exp(-pd * pd * 1.7);
  }
  // Mirror Lake, the oasis pond and Smuggler's Cove are carved basins.
  const lake = Math.hypot((x - 152) / 18, (y - 119) / 11);
  if (lake < 1.25) e = lerp(0.10, e, clamp((lake - 0.72) / 0.53, 0, 1));
  const pond = Math.hypot(x - 196, y - 90) / 4.6;
  if (pond < 1.4) e = lerp(0.15, e, clamp((pond - 0.7) / 0.7, 0, 1));
  const cove = Math.hypot((x - 33) / 11, (y - 106) / 8);
  if (cove < 1.2) e = lerp(0.12, e, clamp((cove - 0.65) / 0.55, 0, 1));
  // The fen river threads from Mirror Lake south to the sea.
  const river = Math.min(
    distToSegment(x, y, 152, 128, 154, 146),
    distToSegment(x, y, 154, 146, 160, 166));
  if (river < 3.4) e = lerp(0.16, e, clamp((river - 1.2) / 2.2, 0, 1));
  for (const f of FLATTENS) {
    const fd = Math.hypot(x - f.x, y - f.y) / f.r;
    if (fd < 1) e = lerp(f.e, e, fd * fd * (3 - 2 * fd));
  }
  // Saffron Harbor is a drowned valley: a bay reaching from the dock
  // south to the open sea, so the Petrel's Sister can truly sail.
  const bay = distToSegment(x, y, 70, 141, 67, 170);
  if (bay < 8.5) e = lerp(0.125, e, clamp((bay - 4.2) / 4.3, 0, 1));
  const bayHead = Math.hypot((x - 70) / 9, (y - 144) / 7);
  if (bayHead < 1.2) e = lerp(0.14, e, clamp((bayHead - 0.65) / 0.55, 0, 1));
  return e;
}

const FIELDS = [
  { x: 106, y: 120, w: 13, h: 7, b: BIOME.FIELD_GOLD },
  { x: 120, y: 121, w: 10, h: 6, b: BIOME.FIELD_GREEN },
  { x: 107, y: 129, w: 11, h: 6, b: BIOME.PLOWED },
  { x: 119, y: 130, w: 12, h: 6, b: BIOME.FIELD_GOLD },
  { x: 96, y: 128, w: 8, h: 6, b: BIOME.FIELD_GREEN },
];

function biomeAt(x, y, e, moisture) {
  if (e < 0.145) return BIOME.DEEP;
  if (e < 0.20) return BIOME.WATER;
  if (e < 0.235) return BIOME.SHALLOW;
  // Biome borders wander with noise, so no straight edges on the map.
  const desertEdge = 192 + (fbm(x, y, 26, 3, 55) - 0.5) * 38;
  const desertMask = x > desertEdge && y > 58 + (fbm(x, y, 30, 2, 56) - 0.5) * 22 &&
    y < 144 + (fbm(x, y, 28, 3, 58) - 0.5) * 26;
  const fenMask = Math.hypot(x - 152, y - 151) < 17 || (y > 138 && x > 138 && x < 172);
  const snowLine = 0.94 - (fbm(x, y, 18, 3, 57) - 0.5) * 0.09;
  if (e > snowLine || (e > 0.84 && y < 62)) return BIOME.SNOW;
  if (e > 0.78) return BIOME.ROCK;
  if (desertMask && e < 0.72) return BIOME.DESERT;
  if (fenMask && e < 0.42) return BIOME.SWAMP;
  if (e < 0.27) return BIOME.SAND;
  for (const f of FIELDS) {
    if (x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.h) return f.b;
  }
  const villageD = Math.hypot((x - 88) / 9.5, (y - 118) / 7.5);
  if (villageD < 1) return BIOME.PLAZA;
  const pineZone = y < 58 || Math.hypot(x - 179, y - 37) < 34;
  if (moisture > 0.56 && e > 0.34) return pineZone ? BIOME.PINE : BIOME.FOREST;
  if (moisture > 0.47 && x < 150) return BIOME.MEADOW;
  return BIOME.GRASS;
}

// ---- Buildings: authored, named, and collidable ----------------------
// Each entry: tile position, kind, size in tiles, roof colour, label.
function authoredBuildings() {
  const B = [];
  const house = (x, y, roof, label = '') => B.push({ kind: 'house', x, y, w: 3.4, h: 2.8, roof, label });
  // Mallowbrook: a ring of cottages around the plaza and well.
  house(82, 112, '#b5533c', 'Baker’s cottage'); house(87, 110.5, '#7a5c9e', 'Keeper Maera’s house');
  house(93, 111, '#3f7d8c', 'The Drowsy Eel inn'); house(96, 116, '#b5533c');
  house(94, 122, '#c98a3d', 'Smithy'); house(88, 125, '#5d8a4a');
  house(81, 123, '#3f7d8c', 'Herb shop'); house(79, 117, '#c98a3d');
  house(84, 115, '#a04a5e'); house(92, 119, '#5d8a4a', 'Stable');
  B.push({ kind: 'well', x: 88, y: 118, w: 1.4, h: 1.4, label: 'Mallowbrook well' });
  B.push({ kind: 'stall', x: 85.5, y: 120.5, w: 2.2, h: 1.6, roof: '#c94f4f', label: 'Market stall' });
  B.push({ kind: 'stall', x: 90.5, y: 120.5, w: 2.2, h: 1.6, roof: '#3f7d8c', label: 'Market stall' });
  B.push({ kind: 'stall', x: 88, y: 115.5, w: 2.2, h: 1.6, roof: '#e0a83c', label: 'Market stall' });
  // Saffron Harbor and Gullspire.
  house(66, 136, '#3f7d8c', 'Fisher’s hut'); house(74, 135, '#b5533c');
  B.push({ kind: 'dock', x: 70, y: 143, w: 2, h: 6, label: 'Saffron dock' });
  B.push({ kind: 'dock', x: 140, y: 119, w: 6, h: 1.8, label: 'Mirror Lake jetty' });
  B.push({ kind: 'lighthouse', x: 52, y: 139, w: 3, h: 3, label: 'Gullspire Light' });
  house(56, 142, '#e8e0cc', 'Lightkeeper’s cottage');
  // Landmarks.
  B.push({ kind: 'windmill', x: 105, y: 103, w: 3.4, h: 3.4, label: 'Barleycorn Windmill' });
  B.push({ kind: 'castle', x: 141, y: 57, w: 13, h: 10, label: 'Thornkeep' });
  B.push({ kind: 'giantTree', x: 57, y: 83, w: 5, h: 5, label: 'The Grandmother Oak' });
  B.push({ kind: 'stones', x: 66, y: 49, w: 7, h: 7, label: 'Whisperpine Stones' });
  B.push({ kind: 'ruins', x: 97, y: 43, w: 11, h: 8, label: 'The Sunken Court' });
  house(116, 124, '#a04a5e', 'Tallow farmhouse');
  B.push({ kind: 'barn', x: 110, y: 133, w: 4.4, h: 3.2, roof: '#9e4038', label: 'Tallow barn' });
  house(156, 149, '#5d7a4a', 'Frogmother’s hut');
  B.push({ kind: 'tent', x: 203, y: 90, w: 3, h: 2.6, roof: '#c96f3d', label: 'Caravan tent' });
  B.push({ kind: 'tent', x: 206, y: 95, w: 3, h: 2.6, roof: '#7a5c9e', label: 'Caravan tent' });
  B.push({ kind: 'wreck', x: 37, y: 108, w: 5, h: 3, label: 'The wreck of the Petrel' });
  for (const l of LANTERNS) {
    B.push({ kind: l.id === 'great' ? 'greatLantern' : 'shrine', x: l.x, y: l.y, w: 1.6, h: 1.6, label: l.name, lanternId: l.id });
  }
  return B;
}

// Ember shards: twenty-four glints hidden off the beaten road, so the
// shortcut and the detour both pay.
const SHARD_TILES = [
  [57, 79], [44, 96], [36, 101], [63, 133], [76, 146], [98, 98], [112, 88],
  [124, 79], [133, 70], [151, 44], [166, 34], [186, 28], [196, 52], [212, 76],
  [226, 104], [232, 132], [214, 140], [188, 128], [168, 158], [140, 164],
  [118, 148], [92, 138], [72, 58], [84, 34],
];

export function buildWorld() {
  const elev = new Float32Array(WORLD_W * WORLD_H);
  const biome = new Uint8Array(WORLD_W * WORLD_H);
  const road = new Uint8Array(WORLD_W * WORLD_H); // 1 road, 2 bridge
  const roadDist = new Float32Array(WORLD_W * WORLD_H);
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      const i = y * WORLD_W + x;
      const e = elevationAt(x, y);
      elev[i] = e;
      const moisture = fbm(x, y, 42, 4, 41) + clamp((140 - x) / 170, -0.07, 0.08);
      biome[i] = biomeAt(x, y, e, moisture);
      const rd = roadDistance(x, y);
      roadDist[i] = rd;
      if (rd < 1.25) road[i] = e < 0.235 ? 2 : 1;
    }
  }

  const buildings = authoredBuildings();
  const nearBuilding = (x, y, pad) => buildings.some((b) =>
    Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(y - b.y) < b.h / 2 + pad);
  const nearLantern = (x, y) => LANTERNS.some((l) => Math.hypot(x - l.x, y - l.y) < 2.4);

  // Scatter the living dressing: forests, palms, cacti, rocks, reeds.
  const props = [];
  for (let y = 2; y < WORLD_H - 2; y++) {
    for (let x = 2; x < WORLD_W - 2; x++) {
      const i = y * WORLD_W + x;
      const b = biome[i];
      // Keep roads, the plaza and doorsteps clear of trees, so routes
      // read at a glance and the bearer is never swallowed by canopy.
      if (road[i] || roadDist[i] < 2.05 || b === BIOME.PLAZA ||
          nearBuilding(x, y, 1.2) || nearLantern(x, y)) continue;
      const r = hash2(x, y, 77);
      const jx = (hash2(x, y, 78) - 0.5) * 0.8, jy = (hash2(x, y, 79) - 0.5) * 0.8;
      const px = (x + 0.5 + jx) * TILE, py = (y + 0.5 + jy) * TILE;
      const s = 0.72 + hash2(x, y, 80) * 0.42;
      const put = (kind, solid) => props.push({ kind, x: px, y: py, s, seed: hash2(x, y, 81), solid });
      if (b === BIOME.FOREST) { if (r < 0.21) put('oak', 1); else if (r < 0.28) put('bush', 0); else if (r < 0.33) put('flowers', 0); }
      else if (b === BIOME.PINE) { if (r < 0.26) put('pine', 1); else if (r < 0.31) put('rock', 1); }
      else if (b === BIOME.GRASS || b === BIOME.MEADOW) {
        if (r < 0.032) put(hash2(x, y, 82) < 0.3 ? 'appleTree' : 'oak', 1);
        else if (r < 0.075) put('bush', 0);
        else if (r < 0.16) put('flowers', 0);
        else if (r < 0.20) put('tuft', 0);
      } else if (b === BIOME.SAND) {
        if (r < 0.05 && y > 60) put('palm', 1);
        else if (r < 0.09) put('shells', 0);
        else if (r < 0.11) put('rock', 1);
      } else if (b === BIOME.DESERT) {
        if (r < 0.035) put('cactus', 1);
        else if (r < 0.065) put('deadTree', 1);
        else if (r < 0.10) put('bones', 0);
        else if (r < 0.14) put('rock', 1);
      } else if (b === BIOME.SNOW) { if (r < 0.10) put('snowPine', 1); else if (r < 0.15) put('rock', 1); }
      else if (b === BIOME.ROCK) { if (r < 0.16) put('rock', 1); else if (r < 0.20) put('pine', 1); }
      else if (b === BIOME.SWAMP) {
        if (r < 0.14) put('mushroom', 0);
        else if (r < 0.22) put('deadTree', 1);
        else if (r < 0.30) put('reeds', 0);
      } else if (b === BIOME.SHALLOW) { if (r < 0.10) put('reeds', 0); else if (r < 0.13) put('lily', 0); }
      else if (b === BIOME.FIELD_GOLD || b === BIOME.FIELD_GREEN) { if (r < 0.5) put('crop', 0); }
    }
  }
  // Oasis palms ring the pond whatever the biome dice said.
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2 + hash2(k, 5, 9) * 0.3;
    props.push({ kind: 'palm', x: (196 + Math.cos(a) * 5.6) * TILE, y: (90 + Math.sin(a) * 5.6) * TILE, s: 1 + hash2(k, 6, 9) * 0.4, seed: hash2(k, 7, 9), solid: 1 });
  }

  // Colliders in a coarse bucket grid so movement stays cheap.
  const colliders = [];
  for (const p of props) if (p.solid) colliders.push({ x: p.x, y: p.y, r: 11 * p.s });
  for (const b of buildings) {
    if (b.kind === 'dock' || b.kind === 'stones' || b.kind === 'ruins') continue;
    if (b.kind === 'castle') {
      colliders.push({ x: b.x * TILE, y: (b.y - 1) * TILE, r: 5.4 * TILE });
    } else if (b.kind === 'giantTree') {
      colliders.push({ x: b.x * TILE, y: b.y * TILE, r: 1.5 * TILE });
    } else {
      colliders.push({ x: b.x * TILE, y: b.y * TILE, r: Math.min(b.w, b.h) * TILE * 0.42 });
    }
  }
  const buckets = new Map();
  const cell = TILE * 4;
  for (const c of colliders) {
    const key = Math.floor(c.x / cell) + ',' + Math.floor(c.y / cell);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(c);
  }

  const shards = SHARD_TILES.map(([x, y], i) => ({ id: i, x: x * TILE, y: y * TILE, taken: false }));
  return { elev, biome, road, props, buildings, colliders, buckets, cell, shards };
}

// ---- Queries the rest of the game asks the island ---------------------
export function tileIndexAt(world, px, py) {
  const tx = clamp(Math.floor(px / TILE), 0, WORLD_W - 1);
  const ty = clamp(Math.floor(py / TILE), 0, WORLD_H - 1);
  return ty * WORLD_W + tx;
}
export function biomeAtPx(world, px, py) { return world.biome[tileIndexAt(world, px, py)]; }
export function elevAtPx(world, px, py) { return world.elev[tileIndexAt(world, px, py)]; }
export function roadAtPx(world, px, py) { return world.road[tileIndexAt(world, px, py)]; }
export function isWaterBiome(b) { return b === BIOME.DEEP || b === BIOME.WATER || b === BIOME.SHALLOW; }

// Can a traveller stand here? mode: 'foot' | 'boat' | 'cart'.
export function passable(world, px, py, mode) {
  if (px < TILE || py < TILE || px > (WORLD_W - 1) * TILE || py > (WORLD_H - 1) * TILE) return false;
  const i = tileIndexAt(world, px, py);
  const b = world.biome[i], e = world.elev[i];
  if (mode === 'boat') return isWaterBiome(b) || world.road[i] === 2;
  if (world.road[i] === 2) return true;              // bridges carry everyone
  if (b === BIOME.DEEP || b === BIOME.WATER) return false;
  if (mode === 'cart' && b === BIOME.SHALLOW) return false;
  if (e > 0.99) return false;                        // the summit itself
  return true;
}

export function hitsCollider(world, px, py, radius) {
  const cell = world.cell;
  const cx = Math.floor(px / cell), cy = Math.floor(py / cell);
  for (let gy = cy - 1; gy <= cy + 1; gy++) {
    for (let gx = cx - 1; gx <= cx + 1; gx++) {
      const list = world.buckets.get(gx + ',' + gy);
      if (!list) continue;
      for (const c of list) {
        const rr = radius + c.r;
        if ((px - c.x) ** 2 + (py - c.y) ** 2 < rr * rr) return true;
      }
    }
  }
  return false;
}

// Ground speed multiplier: roads are kind, sand and fen are not.
export function groundFactor(world, px, py) {
  const i = tileIndexAt(world, px, py);
  if (world.road[i] === 1) return 1.22;
  switch (world.biome[i]) {
    case BIOME.SHALLOW: return 0.55;
    case BIOME.SAND: return 0.82;
    case BIOME.SWAMP: return 0.68;
    case BIOME.DESERT: return 0.86;
    case BIOME.SNOW: return 0.78;
    case BIOME.FOREST: case BIOME.PINE: return 0.92;
    default: return 1;
  }
}

export { PLACES, LANTERNS, ROADS };
