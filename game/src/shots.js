// shots.js — stages the four screenshots the entry is judged by.
// Each is a real moment of the real game, reached through ?shot=name:
// the cover on the windmill road at golden hour, the parchment map,
// sailing past Gullspire at dusk, and dawn on the Pale Crown.

import { TILE, PLACES } from './config.js';

const at = (x, y) => ({ x: x * TILE, y: y * TILE });

export function applyShot(G, name) {
  G.shot = name;
  G.time = 14.6;
  G.playTime = 754;
  G.weather = 'clear';
  G.localWeather = 'clear';
  G.inv.apples = 4;
  G.inv.shards = 9;
  G.player.health = 100;
  G.player.stamina = 86;
  G.toasts = [];
  G.dialogue = null;
  G.prompt = null;

  if (name === 'cover') {
    // Golden hour on the road between Mallowbrook and the windmill:
    // cottages below, sails above, the route to the harbor on the map.
    G.mode = 'play';
    G.hour = 17.55;
    G.questStage = 2;                    // carry the letter to Old Tam
    G.lit = new Set(['village']);
    G.flags.hasOil = true;
    G.discovered = new Set(['village', 'windmill', 'farm', 'harbor']);
    Object.assign(G.player, at(97.5, 108.5), { angle: 2.25, facing: -1, moving: true, walk: 2.1 });
    Object.assign(G.cart, at(101, 106.5), { angle: -0.72, speed: 0 });
    Object.assign(G.camera, at(97, 106.5), { zoom: 0.92 });
    G.regionName = 'Barleycorn Windmill';
    G.toasts = [{ text: '✦  Barleycorn Windmill discovered  ✦', born: G.time - 0.6, until: G.time + 4, big: true }];
  } else if (name === 'map') {
    // The parchment map mid-errand: two lanterns burning, the relic
    // hunt under way, the gold route bowed toward the Sunken Court.
    G.mode = 'map';
    G.hour = 10.2;
    G.questStage = 4;                    // gather the three embers
    G.lit = new Set(['village', 'lighthouse']);
    G.flags.hasOil = true;
    G.flags.boatUnlocked = true;
    G.relicsTaken = new Set(['oak']);
    G.discovered = new Set(['village', 'harbor', 'lighthouse', 'windmill', 'farm',
      'giantTree', 'stones', 'cove', 'grove', 'lake']);
    Object.assign(G.player, at(72, 62), { angle: -0.9, facing: 1 });
    Object.assign(G.camera, at(72, 62), { zoom: 1.05 });
    G.regionName = 'Whisperpine';
  } else if (name === 'boat') {
    // Sailing the Petrel's Sister past Gullspire as its beam wakes.
    G.mode = 'play';
    G.hour = 18.65;
    G.questStage = 4;
    G.lit = new Set(['village', 'lighthouse']);
    G.flags.hasOil = true;
    G.flags.boatUnlocked = true;
    G.relicsTaken = new Set(['oak']);
    G.discovered = new Set(['village', 'harbor', 'lighthouse', 'windmill', 'farm', 'giantTree', 'cove']);
    Object.assign(G.boat, at(45.5, 146.5), { angle: -2.55, speed: 265 });
    Object.assign(G.player, at(45.5, 146.5), { angle: -2.55, facing: -1 });
    G.riding = 'boat';
    Object.assign(G.camera, at(44, 140), { zoom: 1.0 });
    G.regionName = 'Gullspire Light';
    G.toasts = [{ text: 'Sailing the Petrel’s Sister — F to come ashore', born: G.time - 0.6, until: G.time + 4, big: false }];
  } else if (name === 'peak') {
    // Dawn above the clouds: snow, aurora fading, the sixth lantern
    // waiting and five lights answering far below.
    G.mode = 'play';
    G.hour = 6.35;
    G.questStage = 10;                   // light the Pale Crown lantern
    G.lit = new Set(['village', 'lighthouse', 'stones', 'fen', 'oasis']);
    G.flags.hasOil = true;
    G.flags.boatUnlocked = true;
    G.flags.fenCharm = true;
    G.flags.waterskin = true;
    G.relicsTaken = new Set(['court', 'oak', 'petrel']);
    G.inv.shards = 17;
    G.discovered = new Set(Object.keys(PLACES));
    G.localWeather = 'snow';
    Object.assign(G.player, at(175.5, 47.5), { angle: -2.2, facing: -1, moving: true, walk: 1.2 });
    Object.assign(G.camera, at(174.5, 46.5), { zoom: 1.02 });
    G.regionName = 'The Pale Crown';
    G.toasts = [{ text: '✦  The Pale Crown discovered  ✦', born: G.time - 0.6, until: G.time + 4, big: true }];
  } else {
    return false;
  }
  G.objective = null;   // main.js recomputes it from the stage
  return true;
}
