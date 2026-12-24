// config.js — the vale's constants: world size, palette, place names,
// tuning for movement, weather and the day. One clear job: numbers and
// names every other module agrees on.

export const TILE = 32;                 // world pixels per tile
export const WORLD_W = 260;             // island grid, in tiles
export const WORLD_H = 190;
export const WORLD_PX_W = WORLD_W * TILE;
export const WORLD_PX_H = WORLD_H * TILE;
export const SEED = 20261224;

// Tile-space anchor points for every named place on the island.
// Roads, quests, the map and the compass all read from this table.
export const PLACES = {
  village:    { x: 88,  y: 118, name: 'Mallowbrook Village', kind: 'village' },
  harbor:     { x: 70,  y: 139, name: 'Saffron Harbor',      kind: 'harbor' },
  lighthouse: { x: 52,  y: 139, name: 'Gullspire Light',     kind: 'lighthouse' },
  windmill:   { x: 105, y: 103, name: 'Barleycorn Windmill', kind: 'windmill' },
  farm:       { x: 114, y: 127, name: 'Tallow Fields',       kind: 'farm' },
  giantTree:  { x: 57,  y: 83,  name: 'The Grandmother Oak', kind: 'tree' },
  stones:     { x: 66,  y: 49,  name: 'Whisperpine Stones',  kind: 'stones' },
  ruins:      { x: 97,  y: 43,  name: 'The Sunken Court',    kind: 'ruins' },
  castle:     { x: 141, y: 57,  name: 'Thornkeep',           kind: 'castle' },
  lake:       { x: 152, y: 119, name: 'Mirror Lake',         kind: 'lake' },
  swamp:      { x: 152, y: 151, name: 'Frogmother Fen',      kind: 'swamp' },
  oasis:      { x: 199, y: 93,  name: 'Amber Oasis',         kind: 'oasis' },
  desert:     { x: 219, y: 117, name: 'The Amber Wastes',    kind: 'desert' },
  peak:       { x: 179, y: 37,  name: 'The Pale Crown',      kind: 'peak' },
  cove:       { x: 36,  y: 104, name: 'Smuggler’s Cove',     kind: 'cove' },
  grove:      { x: 124, y: 82,  name: 'Firefly Hollow',      kind: 'grove' },
};

// The seven lanterns of the vale, in the order the Keeper sends you.
// `at` is tile space; lighting one unlocks it as a fast-travel shrine.
export const LANTERNS = [
  { id: 'village',    name: 'Mallowbrook Lantern',  x: 93,  y: 112 },
  { id: 'lighthouse', name: 'Gullspire Lantern',    x: 57,  y: 135 },
  { id: 'stones',     name: 'Whisperpine Lantern',  x: 69,  y: 52 },
  { id: 'fen',        name: 'Frogmother Lantern',   x: 149, y: 147 },
  { id: 'oasis',      name: 'Amber Lantern',        x: 202, y: 97 },
  { id: 'peak',       name: 'Pale Crown Lantern',   x: 173, y: 45 },
  { id: 'great',      name: 'The Great Lantern',    x: 141, y: 64 },
];

// Terrain palette, painterly and readable from far away. Each biome has
// a base, a light and a dark tone; the terrain painter mixes them with
// noise so meadows ripple and dunes stripe.
export const PALETTE = {
  deepWater:  '#1d4e6e', water: '#2a6d94', shallow: '#4d97b5', foam: '#cfe8ec',
  sand:       '#e8d29a', sandDark: '#d9bc7c',
  grass:      '#7fae56', grassLight: '#9cc46e', grassDark: '#5f8f42',
  meadow:     '#a8c46a', forestFloor: '#4e7a45', pineFloor: '#3f6b46',
  farmGold:   '#d9b45c', farmGreen: '#8fae4e', plowed: '#8a6844',
  desert:     '#e3c07e', desertDark: '#cfa45e', dune: '#eed49c',
  rock:       '#8d8a94', rockDark: '#6d6a76', snow: '#eef2f5', snowShade: '#cfdce8',
  swamp:      '#5c7a52', swampDark: '#46603f', mud: '#6e5a40',
  road:       '#c9a876', roadEdge: '#a9885c', plaza: '#b8a88e',
  ink:        '#22303c', parchment: '#f3e5c3', parchmentDark: '#e2cf9f',
  lantern:    '#ffb84d', lanternCore: '#ffe9b0', teal: '#1f7a72',
};

export const TUNING = {
  walkSpeed: 168,          // px/s on foot
  runSpeed: 272,           // px/s sprinting (drains stamina)
  wadeSpeed: 92,           // shallow water
  roadBonus: 1.22,         // roads reward route choice
  boatSpeed: 330,
  cartSpeed: 380,
  staminaMax: 100,
  dayLengthSeconds: 480,   // one full day/night cycle
  startHour: 9.4,
  interactRadius: 54,
  shardTotal: 24,
};
