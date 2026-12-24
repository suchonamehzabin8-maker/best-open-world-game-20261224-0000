// npcs.js — the vale's inhabitants and wildlife: who they are, where
// they wander, what they say when you stop to talk. Drawing is in
// actors.js; quest logic that listens to them is in quests.js.

import { TILE } from './config.js';
import { clamp } from './random.js';

// Villagers and keepers. `home` and `roam` are tile space; each walks
// between spots near home, pauses, and turns to face you when close.
export function makeNpcs() {
  const defs = [
    { id: 'maera', name: 'Keeper Maera', role: 'Lantern-keeper of Mallowbrook', x: 88, y: 114.5, roam: 3.5,
      cloak: '#7a5c9e', hair: '#d8d2c4', hat: 'bun', skin: '#c98d64' },
    { id: 'baker', name: 'Pell the Baker', role: 'Bakes dawn rolls', x: 83, y: 115, roam: 4,
      cloak: '#c98a3d', hair: '#4a3220', hat: null, skin: '#e8b48c' },
    { id: 'smith', name: 'Bruna the Smith', role: 'Mends anything iron', x: 93, y: 124, roam: 3,
      cloak: '#8a4a3a', hair: '#2c2018', hat: null, skin: '#a8744c' },
    { id: 'herbalist', name: 'Sister Wren', role: 'Herbalist and beekeeper', x: 82, y: 121, roam: 4.5,
      cloak: '#5d8a4a', hair: '#8a5a2c', hat: 'straw', skin: '#f0c8a0' },
    { id: 'fisher', name: 'Old Tam', role: 'Fisher of Saffron Harbor', x: 69, y: 137.5, roam: 3,
      cloak: '#3f7d8c', hair: '#d8d2c4', hat: 'straw', skin: '#c98d64' },
    { id: 'lightkeeper', name: 'Ivo Gullspire', role: 'Keeper of the Light', x: 55, y: 140, roam: 3.5,
      cloak: '#c94f4f', hair: '#4a3220', hat: null, skin: '#e8b48c' },
    { id: 'miller', name: 'Hessa Miller', role: 'Windmill keeper', x: 103, y: 106, roam: 4,
      cloak: '#b5533c', hair: '#6b4a2c', hat: 'bun', skin: '#f0c8a0' },
    { id: 'farmer', name: 'Jory Tallow', role: 'Farmer of the gold fields', x: 114, y: 130, roam: 6,
      cloak: '#7fae4e', hair: '#4a3220', hat: 'straw', skin: '#c98d64' },
    { id: 'frogmother', name: 'The Frogmother', role: 'Witch of the fen, mostly kind', x: 154, y: 150, roam: 4,
      cloak: '#46603f', hair: '#d8d2c4', hat: 'hood', skin: '#a8c49a' },
    { id: 'caravaneer', name: 'Zafira of the Amber Road', role: 'Caravan master', x: 201, y: 95.5, roam: 4,
      cloak: '#c96f3d', hair: '#2c2018', hat: 'hood', skin: '#a8744c' },
    { id: 'warden', name: 'Warden Cael', role: 'Last warden of Thornkeep', x: 141, y: 66.5, roam: 3,
      cloak: '#5d6e9e', hair: '#8a8a94', hat: null, skin: '#e8b48c' },
    { id: 'child', name: 'Pip', role: 'Collector of shiny things', x: 90, y: 117, roam: 7,
      cloak: '#e0a83c', hair: '#8a5a2c', hat: null, skin: '#f0c8a0', scale: 0.72 },
  ];
  return defs.map((d, i) => ({
    ...d,
    x: d.x * TILE, y: d.y * TILE,
    homeX: d.x * TILE, homeY: d.y * TILE,
    tx: d.x * TILE, ty: d.y * TILE,
    facing: i % 2 ? -1 : 1, walk: i * 1.7, moving: false,
    wait: 1 + (i % 5), speed: d.id === 'child' ? 96 : 52,
    scale: d.scale || 1,
  }));
}

// Wildlife herds and loners, each with a home range it drifts inside.
export function makeAnimals() {
  const defs = [
    ['deer', 76, 74], ['deer', 80, 78], ['deer', 72, 80], ['deer', 122, 86],
    ['deer', 126, 90], ['deer', 48, 66], ['fox', 98, 92], ['fox', 160, 76],
    ['rabbit', 96, 116], ['rabbit', 100, 130], ['rabbit', 84, 132],
    ['crab', 64, 144], ['crab', 78, 146], ['crab', 44, 132],
  ];
  const animals = defs.map(([kind, x, y], i) => ({
    kind, x: x * TILE, y: y * TILE, homeX: x * TILE, homeY: y * TILE,
    tx: x * TILE, ty: y * TILE, facing: 1, walk: i * 2.3, moving: false,
    wait: i % 4, speed: kind === 'fox' ? 120 : kind === 'deer' ? 84 : 64, roam: 9,
  }));
  // The Tallow sheep flock.
  for (let i = 0; i < 8; i++) {
    animals.push({
      kind: 'sheep', x: (108 + (i % 4) * 2.2) * TILE, y: (138 + Math.floor(i / 4) * 2.4) * TILE,
      homeX: 111 * TILE, homeY: 139 * TILE, tx: 111 * TILE, ty: 139 * TILE,
      facing: i % 2 ? -1 : 1, walk: i, moving: false, wait: i, speed: 40, roam: 7,
    });
  }
  return animals;
}

// Birds circle thermals and coastlines overhead, purely for joy.
export function makeBirds() {
  const birds = [];
  const anchors = [
    [52, 132, 'gull'], [70, 146, 'gull'], [36, 100, 'gull'], [152, 112, 'song'],
    [88, 110, 'song'], [141, 50, 'song'], [199, 86, 'song'], [179, 30, 'gull'],
  ];
  anchors.forEach(([x, y, kind], i) => {
    for (let k = 0; k < 3; k++) {
      birds.push({
        kind, cx: x * TILE, cy: y * TILE, r: 90 + k * 55,
        a: i + k * 2.1, speed: 0.16 + k * 0.045, phase: k * 1.9 + i,
        x: x * TILE, y: y * TILE,
      });
    }
  });
  return birds;
}

// Wander: pick a spot near home, amble to it, pause, repeat. Deer and
// rabbits bolt a little when you sprint up behind them.
export function updateWanderer(w, dt, player, rng) {
  const dx = w.tx - w.x, dy = w.ty - w.y;
  const d = Math.hypot(dx, dy);
  let speed = w.speed;
  if (player && w.kind && (w.kind === 'deer' || w.kind === 'rabbit' || w.kind === 'fox')) {
    const pd = Math.hypot(player.x - w.x, player.y - w.y);
    if (pd < 110 && player.speedNow > 190) {
      w.tx = w.x + (w.x - player.x) * 2.2;
      w.ty = w.y + (w.y - player.y) * 2.2;
      speed = w.speed * 2.1;
      w.wait = 0;
    }
  }
  if (d < 8) {
    w.moving = false;
    w.wait -= dt;
    if (w.wait <= 0) {
      const a = rng() * Math.PI * 2;
      const r = (0.25 + rng() * 0.75) * w.roam * TILE;
      w.tx = clamp(w.homeX + Math.cos(a) * r, TILE * 3, TILE * 256);
      w.ty = clamp(w.homeY + Math.sin(a) * r * 0.75, TILE * 3, TILE * 186);
      w.wait = 1.5 + rng() * 4;
    }
    return;
  }
  w.moving = true;
  w.x += (dx / d) * speed * dt;
  w.y += (dy / d) * speed * dt;
  w.walk += dt * speed * 0.055;
  if (Math.abs(dx) > 4) w.facing = dx > 0 ? 1 : -1;
}

export function updateBirds(birds, dt, t) {
  for (const b of birds) {
    b.a += b.speed * dt;
    b.x = b.cx + Math.cos(b.a) * b.r;
    b.y = b.cy + Math.sin(b.a) * b.r * 0.55 - 130 - Math.sin(t * 0.7 + b.phase) * 16;
  }
}

// What people say when the quest is not pointing at them. Two lines each,
// cycled; the vale feels lived in because of small talk like this.
export const SMALL_TALK = {
  maera: ['The lanterns remember every hand that lit them. Yours will do nicely.',
    'Dusk comes earlier each year the lanterns stay dark. Walk kindly, bearer.'],
  baker: ['Dawn rolls, still warm! Shame the road to Thornkeep eats appetites.',
    'If you reach the oasis, tell Zafira her saffron buns are missed.'],
  smith: ['Cart wheel wobbling? It always wobbles. That is how you know it is ours.',
    'I shod a horse for the warden once. He paid in riddles. Fair trade.'],
  herbalist: ['Apples from the roadside trees mend more than hunger, dear.',
    'Fireflies gather in the hollow east of the mill. Go at dusk, go quietly.'],
  fisher: ['Mirror Lake at dawn, glass from shore to shore. Fish jump for joy of it.',
    'The Petrel wreck in the cove still holds a shard or two, if you swim careful.'],
  lightkeeper: ['I polish the lens, the gulls polish their opinions of me.',
    'When Gullspire burns again, ships will find Saffron Harbor in any fog.'],
  miller: ['Wind from the west means flour by Friday. Wind from the peak means soup.',
    'You can see three lanterns from my sails. Well. You will, soon.'],
  farmer: ['Sheep counted, fields gold, sky behaving. A farmer asks no more.',
    'Mind the fen road after rain. Frogmother charges a toll of good manners.'],
  frogmother: ['Mind the mushrooms, they mind you back. Apples? I trade fairly.',
    'The fen lantern drank swamp-water for years. Light it gentle, bearer.'],
  caravaneer: ['The Amber Wastes reward the prepared and roast the proud. Carry water.',
    'My camels dream of the oasis. So do I, and I am standing in it.'],
  warden: ['Thornkeep held the vale for nine hundred years. It can hold one more dusk.',
    'When the Great Lantern burns, I shall finally take a holiday.'],
  child: ['I found a shiny shard once! Then a magpie found it faster.',
    'Race you to the windmill! No? Race you to the well, then.'],
};
