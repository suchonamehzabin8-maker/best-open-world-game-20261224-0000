// main.js — Lanternmere's heartbeat: state, the frame loop, walking,
// sailing and carting across the island, talking, lighting, gathering,
// and every screen the bearer passes through. The vale itself is grown
// in world.js, painted in render.js, and storied in quests.js.

import { TILE, WORLD_W, WORLD_H, PLACES, LANTERNS, TUNING } from './config.js';
import {
  buildWorld, BIOME, biomeAtPx, elevAtPx, roadAtPx, passable,
  hitsCollider, groundFactor, isWaterBiome,
} from './world.js';
import { prerenderTerrain, drawScene, daylight } from './render.js';
import { drawHud } from './hud.js';
import {
  drawFullMap, drawJournal, drawTitle, drawPause, drawComplete,
  mapLayout, mapToWorld, titleButtons, pauseButtons, completeButtons,
} from './map.js';
import { makeNpcs, makeAnimals, makeBirds, updateWanderer, updateBirds } from './npcs.js';
import { RELICS, currentStage, objectivePoint, talkTo, lightLantern, applyTalkEffect } from './quests.js';
import { Input } from './input.js';
import { ValeAudio } from './audio.js';
import { applyShot } from './shots.js';
import { clamp, dist, angleDelta, mulberry32 } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = new Input(canvas);
const audio = new ValeAudio();
const rng = mulberry32(987654321);

const view = { w: 1280, h: 720 };
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
  view.w = window.innerWidth;
  view.h = window.innerHeight;
  canvas.width = Math.round(view.w * dpr);
  canvas.height = Math.round(view.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

// The island is grown and painted once; a new game reuses both.
const world = buildWorld();
const terrain = prerenderTerrain(world);

function newGame() {
  for (const s of world.shards) s.taken = false;
  return {
    mode: 'title',           // title | play | map | journal | pause | complete
    showHow: false,
    shot: null,
    world, terrain,
    time: 0, playTime: 0, day: 1,
    hour: TUNING.startHour,
    weather: 'clear', weatherTimer: 70, localWeather: 'clear',
    nearPeak: false,
    player: {
      x: 85.5 * TILE, y: 121 * TILE, angle: -0.6, facing: 1,
      walk: 0, moving: false, speedNow: 0, hop: 0, hopV: 0,
      health: 100, stamina: 100, exhausted: false, stepAcc: 0,
    },
    boat: { x: 70 * TILE, y: 147.5 * TILE, angle: Math.PI / 2, speed: 0 },
    cart: { x: 93.5 * TILE, y: 120.5 * TILE, angle: -2.4, speed: 0, wheel: 0 },
    riding: null,            // null | 'boat' | 'cart'
    camera: { x: 88 * TILE, y: 116 * TILE, zoom: 1.02 },
    npcs: makeNpcs(),
    animals: makeAnimals(),
    birds: makeBirds(),
    particles: [],
    questStage: 0,
    lit: new Set(),
    relics: RELICS,
    relicsTaken: new Set(),
    discovered: new Set(['village']),
    flags: {},
    inv: { apples: 2, shards: 0 },
    objective: null,
    waypoint: null,
    dialogue: null,
    prompt: null,
    interactTarget: null,
    toasts: [],
    talkCount: 0,
    regionName: 'Mallowbrook Village',
    stats: { distance: 0, boatDistance: 0, cartDistance: 0 },
    appleTrees: new Map(),   // tree key -> time it fruits again
    hurtCooldown: 0,
    titlePan: 0,
  };
}

let G = newGame();
window.__lanternmere = () => G;   // a handle for play-testing

const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) {
  applyShot(G, shotName);
  G.objective = objectivePoint(G);
}

function toast(text, big = false, seconds = 4.2) {
  G.toasts.push({ text, big, born: G.time, until: G.time + seconds });
  if (G.toasts.length > 3) G.toasts.shift();
  statusEl.textContent = text;
}

function burst(x, y, kind, count, color = 'rgba(255,205,105,A)') {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const sp = 26 + rng() * 110;
    G.particles.push({
      kind, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 46,
      life: 0.7 + rng() * 0.9, maxLife: 1.6, size: 2.6 + rng() * 3.4, color,
      rot: rng() * Math.PI * 2,
    });
  }
}

// ---- Moving through the vale -------------------------------------------
// Try to step to (nx, ny); slide along obstacles axis by axis so walls
// and shorelines feel kind rather than sticky.
function tryMove(entity, nx, ny, radius, mode) {
  const canStand = (x, y) => {
    if (!passable(world, x, y, mode)) return false;
    if (mode !== 'boat' && hitsCollider(world, x, y, radius)) return false;
    if (mode === 'foot') {
      const climb = elevAtPx(world, x, y) - elevAtPx(world, entity.x, entity.y);
      if (climb > 0.17 && roadAtPx(world, x, y) === 0) return false;
    }
    return true;
  };
  let moved = 0;
  if (canStand(nx, entity.y)) { moved += Math.abs(nx - entity.x); entity.x = nx; }
  if (canStand(entity.x, ny)) { moved += Math.abs(ny - entity.y); entity.y = ny; }
  return moved;
}

function updateOnFoot(dt) {
  const p = G.player;
  let vec = input.moveVector();
  if (!vec && input.mouse.down && !G.dialogue) {
    // Hold the mouse and the bearer walks toward it.
    const wx = G.camera.x + (input.mouse.x - view.w / 2) / G.camera.zoom;
    const wy = G.camera.y + (input.mouse.y - view.h / 2) / G.camera.zoom;
    const d = dist(p.x, p.y, wx, wy);
    if (d > 26) vec = { x: (wx - p.x) / d, y: (wy - p.y) / d };
  }
  const biome = biomeAtPx(world, p.x, p.y);
  const wading = biome === BIOME.SHALLOW && roadAtPx(world, p.x, p.y) === 0;
  const wantRun = input.sprinting && vec && !p.exhausted && !wading;
  let speed = wading ? TUNING.wadeSpeed : wantRun ? TUNING.runSpeed : TUNING.walkSpeed;
  speed *= groundFactor(world, p.x, p.y) / (roadAtPx(world, p.x, p.y) === 1 ? TUNING.roadBonus : 1);
  if (roadAtPx(world, p.x, p.y) === 1) speed *= TUNING.roadBonus;
  if (G.flags.fenCharm && biome === BIOME.SWAMP) speed *= 1.35;

  // Stamina: running and harsh country spend it, rest restores it.
  if (wantRun && vec) p.stamina -= 21 * dt;
  else p.stamina += (vec ? 9 : 17) * dt;
  if (biome === BIOME.DESERT && !G.flags.waterskin && G.hour > 10 && G.hour < 16.5) p.stamina -= 5.5 * dt;
  if (biome === BIOME.SNOW) p.stamina -= 3.2 * dt;
  p.stamina = clamp(p.stamina, 0, TUNING.staminaMax);
  if (p.stamina <= 0.5) p.exhausted = true;
  if (p.exhausted && p.stamina > 28) p.exhausted = false;

  p.moving = Boolean(vec);
  p.speedNow = 0;
  if (vec) {
    const targetAngle = Math.atan2(vec.y, vec.x);
    p.angle += angleDelta(p.angle, targetAngle) * Math.min(1, dt * 14);
    if (Math.abs(vec.x) > 0.18) p.facing = vec.x > 0 ? 1 : -1;
    const moved = tryMove(p, p.x + vec.x * speed * dt, p.y + vec.y * speed * dt, 13, 'foot');
    p.speedNow = moved / Math.max(dt, 0.001);
    p.walk += dt * (wantRun ? 13.5 : 9.5) * clamp(p.speedNow / speed, 0, 1.2);
    G.stats.distance += moved;
    // Footsteps, splashes and dust keep time with the stride.
    p.stepAcc += moved;
    if (p.stepAcc > (wantRun ? 62 : 48)) {
      p.stepAcc = 0;
      audio.footstep(roadAtPx(world, p.x, p.y) === 1, wading);
      if (wading) burst(p.x, p.y - 2, 'splash', 5, 'rgba(200,235,245,A)');
      else if (wantRun && roadAtPx(world, p.x, p.y) === 1) burst(p.x, p.y, 'dust', 3, 'rgba(210,185,145,A)');
    }
    if (moved < speed * dt * 0.25 && G.hurtCooldown <= 0) {
      // Brushing a cactus costs a little health and a yelp of a thud.
      const nearCactus = world.props.some((pr) =>
        pr.kind === 'cactus' && dist(pr.x, pr.y, p.x, p.y) < 30);
      if (nearCactus) {
        p.health = clamp(p.health - 6, 1, 100);
        G.hurtCooldown = 1.4;
        audio.thud();
        toast('Ouch — the Amber Wastes bite back. (Q eats an apple)');
      }
    }
  }
  // Hop: pure joy, and handy over puddles.
  if (input.justPressed(' ') && p.hop === 0) { p.hopV = 235; audio.uiClick(); }
  if (p.hop > 0 || p.hopV > 0) {
    p.hop += p.hopV * dt;
    p.hopV -= 780 * dt;
    if (p.hop <= 0) { p.hop = 0; p.hopV = 0; burst(p.x, p.y, 'dust', 4, 'rgba(210,200,170,A)'); }
  }
}

function updateVehicle(dt, kind) {
  const v = kind === 'boat' ? G.boat : G.cart;
  const vec = input.moveVector();
  const maxSpeed = kind === 'boat' ? TUNING.boatSpeed : TUNING.cartSpeed;
  if (vec) {
    const targetAngle = Math.atan2(vec.y, vec.x);
    const turn = kind === 'boat' ? 1.9 : 2.7;
    v.angle += clamp(angleDelta(v.angle, targetAngle), -turn * dt, turn * dt);
    const aligned = Math.max(0.25, Math.cos(angleDelta(v.angle, targetAngle)));
    v.speed += (kind === 'boat' ? 150 : 230) * aligned * dt;
  }
  const drag = kind === 'boat' ? 0.55 : 0.9;
  v.speed -= v.speed * drag * dt;
  let cap = maxSpeed;
  if (kind === 'cart') cap *= groundFactor(world, v.x, v.y) * (roadAtPx(world, v.x, v.y) === 1 ? 1.18 : 0.82);
  v.speed = clamp(v.speed, 0, cap);
  const nx = v.x + Math.cos(v.angle) * v.speed * dt;
  const ny = v.y + Math.sin(v.angle) * v.speed * dt;
  const beforeX = v.x, beforeY = v.y;
  const moved = tryMove(v, nx, ny, kind === 'boat' ? 20 : 17, kind);
  if (moved < v.speed * dt * 0.3 && v.speed > 60) {
    v.speed *= 0.35;                       // bumped the shore or a wall
    audio.thud();
    if (kind === 'boat') burst(v.x, v.y, 'splash', 10, 'rgba(210,240,248,A)');
  }
  const travelled = dist(beforeX, beforeY, v.x, v.y);
  G.stats.distance += travelled;
  if (kind === 'boat') {
    G.stats.boatDistance += travelled;
    if (v.speed > 90 && rng() < 0.5) {
      burst(v.x - Math.cos(v.angle) * 40, v.y - Math.sin(v.angle) * 40, 'splash', 2, 'rgba(215,242,248,A)');
    }
  } else {
    G.stats.cartDistance += travelled;
    v.wheel += (v.speed * dt) / 17;
    if (v.speed > 150 && rng() < 0.55) burst(v.x, v.y + 8, 'dust', 2, 'rgba(214,192,152,A)');
  }
  G.player.x = v.x;
  G.player.y = v.y;
  G.player.angle = v.angle;
  G.player.facing = Math.cos(v.angle) >= 0 ? 1 : -1;
  G.player.moving = v.speed > 24;
  G.player.speedNow = v.speed;
  G.player.stamina = clamp(G.player.stamina + 12 * dt, 0, 100);
}

// Boarding and leaving the boat and cart (F).
function toggleVehicle() {
  const p = G.player;
  if (G.riding) {
    const v = G.riding === 'boat' ? G.boat : G.cart;
    // Step ashore: search a ring around the vehicle for kind ground.
    for (let r = 44; r <= 130; r += 22) {
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const x = v.x + Math.cos(a) * r, y = v.y + Math.sin(a) * r;
        if (passable(world, x, y, 'foot') && !hitsCollider(world, x, y, 13) &&
            biomeAtPx(world, x, y) !== BIOME.SHALLOW) {
          p.x = x; p.y = y;
          toast(G.riding === 'boat' ? 'You come ashore, boots only slightly wet.' : 'You hop down from the wind-cart.');
          G.riding = null;
          v.speed = 0;
          audio.splash();
          return;
        }
      }
    }
    toast('No kind shore here — sail closer to land first.');
    return;
  }
  if (dist(p.x, p.y, G.boat.x, G.boat.y) < 92) {
    if (!G.flags.boatUnlocked) {
      toast('The Petrel’s Sister is Old Tam’s pride. Ask him first — he is by the dock.');
      return;
    }
    G.riding = 'boat';
    p.x = G.boat.x; p.y = G.boat.y;
    toast('Aboard the Petrel’s Sister. WASD sails, F comes ashore.');
    audio.splash();
  } else if (dist(p.x, p.y, G.cart.x, G.cart.y) < 92) {
    G.riding = 'cart';
    p.x = G.cart.x; p.y = G.cart.y;
    toast('Aboard the wind-cart. Roads are fastest; F hops down.');
    audio.uiClick();
  }
}

// ---- Interacting with the vale -----------------------------------------
function nearestInteractable() {
  const p = G.player;
  if (G.riding) return null;
  let best = null;
  const consider = (d, target) => { if (d < TUNING.interactRadius + 26 && (!best || d < best.d)) best = { d, ...target }; };
  for (const n of G.npcs) consider(dist(p.x, p.y, n.x, n.y), { kind: 'npc', npc: n, label: `E — Talk to ${n.name}` });
  for (const l of LANTERNS) {
    const d = dist(p.x, p.y, l.x * TILE, l.y * TILE);
    if (G.lit.has(l.id)) consider(d, { kind: 'shrine-lit', lantern: l, label: `E — ${l.name} (open map to travel)` });
    else consider(d, { kind: 'shrine', lantern: l, label: `E — Light the ${l.name}` });
  }
  for (const r of RELICS) {
    if (!G.relicsTaken.has(r.id)) consider(dist(p.x, p.y, r.x, r.y), { kind: 'relic', relic: r, label: `E — Take the ${r.name}` });
  }
  for (const b of world.buildings) {
    if (b.kind === 'well') consider(dist(p.x, p.y, b.x * TILE, b.y * TILE), { kind: 'well', label: 'E — Drink from the well' });
    if (b.kind === 'stall') consider(dist(p.x, p.y, b.x * TILE, b.y * TILE), { kind: 'stall', label: 'E — Trade 1 shard for 3 apples' });
  }
  // Apple trees within reach, if they are fruiting.
  for (const prop of world.props) {
    if (prop.kind !== 'appleTree') continue;
    const d = dist(p.x, p.y, prop.x, prop.y);
    if (d > 78) continue;
    const key = `${Math.round(prop.x)},${Math.round(prop.y)}`;
    if ((G.appleTrees.get(key) || 0) <= G.time) {
      consider(d, { kind: 'appleTree', prop, key, label: 'E — Shake the apple tree' });
    }
  }
  if (!G.riding && dist(p.x, p.y, G.boat.x, G.boat.y) < 92) {
    if (!best) best = { d: 0, kind: 'none', label: G.flags.boatUnlocked ? 'F — Board the Petrel’s Sister' : 'F — The Petrel’s Sister (ask Old Tam)' };
  }
  if (!G.riding && dist(p.x, p.y, G.cart.x, G.cart.y) < 92 && !best) {
    best = { d: 0, kind: 'none', label: 'F — Ride the wind-cart' };
  }
  return best;
}

function startDialogue(lines, onDone) {
  G.dialogue = { lines, index: 0, onDone };
  audio.talkBlip();
}

function advanceDialogue() {
  if (!G.dialogue) return;
  if (G.dialogue.index < G.dialogue.lines.length - 1) {
    G.dialogue.index++;
    audio.talkBlip();
  } else {
    const done = G.dialogue.onDone;
    G.dialogue = null;
    if (done) done();
  }
}

function doInteract(target) {
  if (!target) return;
  const p = G.player;
  if (target.kind === 'npc') {
    const { lines, effect } = talkTo(G, target.npc);
    target.npc.facing = p.x >= target.npc.x ? 1 : -1;
    startDialogue(lines, () => {
      const note = applyTalkEffect(G, effect);
      if (note) { toast(note, false, 5.2); audio.chime(); }
      G.objective = objectivePoint(G);
    });
  } else if (target.kind === 'shrine') {
    const result = lightLantern(G, target.lantern.id);
    if (result.ok) {
      audio.fanfare();
      burst(target.lantern.x * TILE, target.lantern.y * TILE - 80, 'spark', 46);
      toast(`✦  ${result.name} is burning  ✦  (${G.lit.size} of 7)`, true, 5);
      startDialogue(result.lines, () => {
        G.objective = objectivePoint(G);
        if (result.finished) {
          G.mode = 'complete';
          burst(p.x, p.y - 60, 'spark', 80);
        }
      });
    } else if (result.lines) {
      startDialogue(result.lines, null);
    }
  } else if (target.kind === 'shrine-lit') {
    G.mode = 'map';
    toast('Click any burning lantern on the map to travel there.');
    audio.uiClick();
  } else if (target.kind === 'relic') {
    G.relicsTaken.add(target.relic.id);
    audio.chime();
    burst(target.relic.x, target.relic.y - 26, 'spark', 34, 'rgba(255,170,80,A)');
    toast(`✦  ${target.relic.name} recovered  (${G.relicsTaken.size} of 3)`, true, 4.6);
    if (G.relicsTaken.size === 3 && currentStage(G).id === 'relics') {
      G.questStage++;
      startDialogue(['Three embers, warm as held hands. The Whisperpine Stones are waiting — north, into the pines.'], null);
    }
    G.objective = objectivePoint(G);
  } else if (target.kind === 'well') {
    p.stamina = 100;
    p.health = clamp(p.health + 12, 0, 100);
    audio.splash();
    burst(p.x, p.y - 30, 'splash', 12, 'rgba(170,225,245,A)');
    toast('Cold, sweet well-water. Breath and heart restored.');
  } else if (target.kind === 'stall') {
    if (G.inv.shards >= 1) {
      G.inv.shards--;
      G.inv.apples += 3;
      audio.chime();
      toast('The stall-keeper winks: “For the bearer, a bargain.” +3 apples');
    } else {
      toast('“Shards for apples, bearer. They glint off the roads.”');
    }
  } else if (target.kind === 'appleTree') {
    G.appleTrees.set(target.key, G.time + 150);
    G.inv.apples += 2;
    audio.eatApple();
    burst(target.prop.x, target.prop.y - 60, 'leaf', 12, '#6fa34e');
    toast('Two apples thump into the grass. (+2, Q to eat)');
  }
}

// ---- The living world around the bearer --------------------------------
const REGION_BY_BIOME = {
  [BIOME.DEEP]: 'The Open Sea', [BIOME.WATER]: 'The Shallows', [BIOME.SHALLOW]: 'The Shallows',
  [BIOME.SAND]: 'The Saffron Coast', [BIOME.GRASS]: 'The Green Vale', [BIOME.MEADOW]: 'The Flower Meadows',
  [BIOME.FOREST]: 'Whisperpine', [BIOME.PINE]: 'The Pine Heights', [BIOME.DESERT]: 'The Amber Wastes',
  [BIOME.ROCK]: 'The Grey Crags', [BIOME.SNOW]: 'The Pale Crown', [BIOME.SWAMP]: 'Frogmother Fen',
  [BIOME.FIELD_GOLD]: 'Tallow Fields', [BIOME.FIELD_GREEN]: 'Tallow Fields',
  [BIOME.PLOWED]: 'Tallow Fields', [BIOME.PLAZA]: 'Mallowbrook Village',
};

function updateWorld(dt) {
  const p = G.player;
  // The day turns; weather drifts in and out.
  G.hour += (dt * 24) / TUNING.dayLengthSeconds;
  if (G.hour >= 24) { G.hour -= 24; G.day++; toast(`Day ${G.day} dawns over Lanternmere.`); }
  G.weatherTimer -= dt;
  if (G.weatherTimer <= 0) {
    const roll = rng();
    G.weather = roll < 0.55 ? 'clear' : roll < 0.8 ? 'cloudy' : 'rain';
    G.weatherTimer = 55 + rng() * 80;
    if (G.weather === 'rain') toast('Rain sweeps in over the vale.');
  }
  const biome = biomeAtPx(world, p.x, p.y);
  G.nearPeak = biome === BIOME.SNOW || dist(p.x, p.y, PLACES.peak.x * TILE, PLACES.peak.y * TILE) < 15 * TILE;
  if (biome === BIOME.SNOW || (biome === BIOME.ROCK && elevAtPx(world, p.x, p.y) > 0.82)) G.localWeather = 'snow';
  else if (biome === BIOME.DESERT && Math.sin(G.time * 0.07) > 0.25) G.localWeather = 'sand';
  else if (G.weather === 'rain' && biome !== BIOME.DESERT) G.localWeather = 'rain';
  else G.localWeather = 'clear';

  // Region name and discovery: named places announce themselves.
  let nearest = null, nearestD = 1e9;
  for (const [id, place] of Object.entries(PLACES)) {
    const d = dist(p.x, p.y, place.x * TILE, place.y * TILE);
    if (d < nearestD) { nearestD = d; nearest = { id, place }; }
    if (d < 7.5 * TILE && !G.discovered.has(id) && G.mode === 'play') {
      G.discovered.add(id);
      toast(`✦  ${place.name} discovered  ✦`, true, 4.6);
      audio.chime();
      burst(p.x, p.y - 50, 'spark', 22);
    }
  }
  G.regionName = nearestD < 15 * TILE ? nearest.place.name : REGION_BY_BIOME[biome];

  // Shards gather themselves when you pass close, with a chime.
  if (!G.riding || G.riding === 'cart') {
    for (const s of world.shards) {
      if (!s.taken && dist(p.x, p.y, s.x, s.y) < 44) {
        s.taken = true;
        G.inv.shards++;
        audio.chime();
        burst(s.x, s.y - 16, 'spark', 18);
        toast(`Ember shard gathered  (${G.inv.shards} of 24)`);
      }
    }
  }

  // People and animals go about their day.
  for (const n of G.npcs) {
    if (G.dialogue) { n.moving = false; continue; }
    updateWanderer(n, dt, null, rng);
  }
  for (const a of G.animals) updateWanderer(a, dt, p, rng);
  updateBirds(G.birds, dt, G.time);

  // Ambient particles: leaves by day, fireflies by night.
  const light = daylight(G.hour);
  if (rng() < 0.35) {
    const a = rng() * Math.PI * 2, r = 120 + rng() * 420;
    const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r * 0.7;
    const b = biomeAtPx(world, x, y);
    if (light.night > 0.45 && (b === BIOME.FOREST || b === BIOME.SWAMP || b === BIOME.MEADOW || b === BIOME.GRASS)) {
      G.particles.push({
        kind: 'firefly', x, y: y - 20 - rng() * 40,
        vx: (rng() - 0.5) * 22, vy: (rng() - 0.5) * 14,
        life: 3.4, maxLife: 3.4, size: 3, color: '',
      });
    } else if (light.night < 0.5 && (b === BIOME.FOREST || b === BIOME.MEADOW || b === BIOME.GRASS)) {
      G.particles.push({
        kind: rng() < 0.5 ? 'leaf' : 'petal', x, y: y - 90 - rng() * 80,
        vx: 14 + rng() * 22, vy: 20 + rng() * 18,
        life: 4.2, maxLife: 4.2, size: 4.4 + rng() * 3,
        color: rng() < 0.5 ? '#86b85c' : '#f2c8d8', rot: rng() * 6,
      });
    }
  }
  for (const part of G.particles) {
    part.life -= dt;
    part.x += part.vx * dt;
    part.y += part.vy * dt;
    if (part.kind === 'spark') part.vy += 130 * dt;
    if (part.kind === 'leaf' || part.kind === 'petal') {
      part.rot += dt * 2.4;
      part.x += Math.sin(G.time * 3 + part.rot) * 26 * dt;
    }
    if (part.kind === 'firefly') {
      part.vx += (rng() - 0.5) * 60 * dt;
      part.vy += (rng() - 0.5) * 40 * dt;
    }
  }
  G.particles = G.particles.filter((part) => part.life > 0);
  G.toasts = G.toasts.filter((t) => G.time < t.until);
  G.hurtCooldown = Math.max(0, G.hurtCooldown - dt);

  // The soundscape follows where you stand.
  const nearWater = isWaterBiome(biome) || dist(p.x, p.y, PLACES.lake.x * TILE, PLACES.lake.y * TILE) < 16 * TILE;
  audio.update(dt, {
    night: light.night, nearWater,
    windiness: clamp(elevAtPx(world, p.x, p.y), 0, 1) * 0.8 + (G.localWeather === 'sand' ? 0.5 : 0),
    raining: G.localWeather === 'rain',
  });
}

// ---- Screens and input --------------------------------------------------
function beginGame() {
  G.mode = 'play';
  G.camera.x = G.player.x;
  G.camera.y = G.player.y;
  toast('Mallowbrook Village — Keeper Maera waits by the well.', false, 5.4);
  audio.ensure();
  audio.chime();
}

function restartGame() {
  const keepTerrain = G.terrain;
  G = newGame();
  G.terrain = keepTerrain;
  beginGame();
}

function handleClick() {
  const mx = input.mouse.x, my = input.mouse.y;
  const hit = (buttons) => buttons.find((b) => mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h);
  if (G.mode === 'title') {
    const b = hit(titleButtons(view));
    if (b?.id === 'begin') beginGame();
    else if (b?.id === 'how') { G.showHow = !G.showHow; audio.ensure(); audio.uiClick(); }
  } else if (G.mode === 'pause') {
    const b = hit(pauseButtons(view));
    if (b?.id === 'resume') G.mode = 'play';
    else if (b?.id === 'sound') { audio.ensure(); toast(audio.toggleMute() ? 'Sound off.' : 'Sound on.'); }
    else if (b?.id === 'restart') restartGame();
  } else if (G.mode === 'complete') {
    const b = hit(completeButtons(view));
    if (b?.id === 'roam') { G.mode = 'play'; toast('The vale is yours, bearer. Shards still glint off the roads.'); }
    else if (b?.id === 'again') restartGame();
  } else if (G.mode === 'map') {
    const layout = mapLayout(view);
    if (mx >= layout.x && mx <= layout.x + layout.w && my >= layout.y && my <= layout.y + layout.h) {
      const wp = mapToWorld(layout, mx, my);
      // Clicking a burning lantern travels there; anywhere else, a waypoint.
      const shrine = LANTERNS.find((l) => G.lit.has(l.id) &&
        dist(wp.x, wp.y, l.x * TILE, l.y * TILE) < 3.4 * TILE);
      if (shrine && !G.riding) {
        G.player.x = shrine.x * TILE;
        G.player.y = (shrine.y + 2.2) * TILE;
        G.camera.x = G.player.x;
        G.camera.y = G.player.y;
        G.mode = 'play';
        burst(G.player.x, G.player.y - 40, 'spark', 40);
        toast(`Lantern-light carries you to the ${shrine.name}.`);
        audio.fanfare();
      } else {
        G.waypoint = wp;
        toast('Waypoint set — follow the blue flag and compass tick.');
        audio.uiClick();
      }
    }
  } else if (G.mode === 'play' && G.dialogue) {
    advanceDialogue();
  }
}

function update(dt) {
  G.time += dt;
  if (input.anyGesture) audio.ensure();
  if (input.mouse.clicked) handleClick();
  if (input.justPressed('n')) {
    audio.ensure();
    toast(audio.toggleMute() ? 'Sound off. (N to restore)' : 'Sound on.');
  }

  if (G.mode === 'title') {
    // A slow aerial drift over the village, mill and harbor.
    G.titlePan += dt * 0.045;
    const stops = [[88, 116], [105, 103], [70, 138], [57, 83], [88, 116]];
    const seg = Math.floor(G.titlePan) % (stops.length - 1);
    const f = G.titlePan - Math.floor(G.titlePan);
    const ease = f * f * (3 - 2 * f);
    G.camera.x = (stops[seg][0] + (stops[seg + 1][0] - stops[seg][0]) * ease) * TILE;
    G.camera.y = (stops[seg][1] + (stops[seg + 1][1] - stops[seg][1]) * ease) * TILE;
    G.camera.zoom = 0.92;
    G.hour = 17.4 + Math.sin(G.time * 0.05) * 0.5;
    updateWorld(dt);
    if (input.justPressed('enter')) beginGame();
    return;
  }

  if (G.mode === 'pause') {
    if (input.justPressed('escape', 'p')) G.mode = 'play';
    return;
  }
  if (G.mode === 'complete') return;

  if (G.mode === 'map' || G.mode === 'journal') {
    if (input.justPressed('escape', 'm', 'j')) G.mode = 'play';
    updateWorld(dt * 0.25);
    return;
  }

  // ---- Play ----
  G.playTime += dt;
  if (input.justPressed('escape', 'p')) { G.mode = 'pause'; return; }
  if (input.justPressed('m')) { G.mode = 'map'; audio.uiClick(); return; }
  if (input.justPressed('j')) { G.mode = 'journal'; audio.uiClick(); return; }
  if (input.mouse.wheel) {
    G.camera.zoom = clamp(G.camera.zoom * (input.mouse.wheel > 0 ? 0.9 : 1.11), 0.68, 1.55);
  }
  if (input.justPressed('q')) {
    if (G.inv.apples > 0) {
      G.inv.apples--;
      G.player.health = clamp(G.player.health + 26, 0, 100);
      G.player.stamina = clamp(G.player.stamina + 45, 0, 100);
      G.player.exhausted = false;
      audio.eatApple();
      toast('Crisp and sweet. Heart and breath return.');
    } else {
      toast('No apples in the satchel. Roadside trees and market stalls provide.');
    }
  }
  if (input.justPressed('f') && !G.dialogue) toggleVehicle();

  G.objective = objectivePoint(G);
  if (G.dialogue) {
    G.player.moving = false;
    G.player.speedNow = 0;
    if (input.justPressed('e', 'enter')) advanceDialogue();
  } else if (G.riding) {
    updateVehicle(dt, G.riding);
  } else {
    updateOnFoot(dt);
  }

  // Waypoint reached?
  if (G.waypoint && dist(G.player.x, G.player.y, G.waypoint.x, G.waypoint.y) < 40) {
    G.waypoint = null;
    toast('Waypoint reached.');
    audio.uiClick();
  }
  // Clicking the ground (a tap, not a hold) sets a waypoint too.
  if (input.mouse.clicked && !G.dialogue && G.mode === 'play') {
    const wx = G.camera.x + (input.mouse.x - view.w / 2) / G.camera.zoom;
    const wy = G.camera.y + (input.mouse.y - view.h / 2) / G.camera.zoom;
    if (dist(wx, wy, G.player.x, G.player.y) > 150) {
      G.waypoint = { x: clamp(wx, TILE, (WORLD_W - 1) * TILE), y: clamp(wy, TILE, (WORLD_H - 1) * TILE) };
    }
  }

  const target = nearestInteractable();
  G.interactTarget = target;
  G.prompt = G.dialogue ? null : target?.label || null;
  if (input.justPressed('e') && !G.dialogue && target) doInteract(target);

  updateWorld(dt);

  // Camera: follows with a lookahead toward where you are heading.
  const lookX = G.player.x + Math.cos(G.player.angle) * (G.riding ? 90 : 46);
  const lookY = G.player.y + Math.sin(G.player.angle) * (G.riding ? 60 : 32) - 24;
  const k = 1 - Math.exp(-dt * 3.4);
  G.camera.x += (lookX - G.camera.x) * k;
  G.camera.y += (lookY - G.camera.y) * k;
  const halfW = view.w / 2 / G.camera.zoom, halfH = view.h / 2 / G.camera.zoom;
  G.camera.x = clamp(G.camera.x, halfW * 0.55, WORLD_W * TILE - halfW * 0.55);
  G.camera.y = clamp(G.camera.y, halfH * 0.55, WORLD_H * TILE - halfH * 0.55);
}

// ---- Render and loop -----------------------------------------------------
function render() {
  drawScene(ctx, G, view);
  if (G.mode === 'title') {
    drawTitle(ctx, G, view, input.mouse);
  } else if (G.mode === 'complete') {
    drawHud(ctx, G, view);
    drawComplete(ctx, G, view, input.mouse);
  } else if (G.mode === 'map') {
    drawFullMap(ctx, G, view);
  } else if (G.mode === 'journal') {
    drawJournal(ctx, G, view);
  } else if (G.mode === 'pause') {
    drawPause(ctx, G, view, input.mouse);
  } else {
    drawHud(ctx, G, view);
  }
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!G.shot) update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
