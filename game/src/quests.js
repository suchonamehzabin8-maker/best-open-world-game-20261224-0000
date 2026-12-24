// quests.js — the story of the seven lanterns: a chain of errands that
// pulls you across the whole island, by road, by sail and by shortcut.
// Each stage names its objective so the compass, minimap and map can
// draw the route; dialogue lives here too, beside the logic it drives.

import { TILE, LANTERNS, PLACES } from './config.js';
import { SMALL_TALK } from './npcs.js';

const px = (x, y) => ({ x: x * TILE, y: y * TILE });
const lanternAt = (id) => { const l = LANTERNS.find((v) => v.id === id); return px(l.x, l.y); };

// Three ember relics sleep in old places; the Whisperpine lantern
// will not catch without them.
export const RELICS = [
  { id: 'court', name: 'Ember of the Sunken Court', ...px(97, 40) },
  { id: 'oak', name: 'Ember of the Grandmother Oak', ...px(60.5, 86.5) },
  { id: 'petrel', name: 'Ember of the Petrel Wreck', ...px(37, 105) },
];

// The chain. `target` resolves where the route line points; `task` is
// the tracker line; `hint` rewards reading the journal (J).
export const QUEST_STAGES = [
  { id: 'meet-keeper', title: 'The Keeper’s Errand',
    task: 'Speak with Keeper Maera in Mallowbrook',
    hint: 'She waits by the well, purple cloak, no patience for dusk.',
    target: () => px(88, 114.5) },
  { id: 'light-village', title: 'First Light',
    task: 'Light the Mallowbrook Lantern (E)',
    hint: 'The shrine stands north-east of the plaza, up the lane.',
    target: () => lanternAt('village') },
  { id: 'letter', title: 'A Letter for the Harbor',
    task: 'Carry Maera’s letter to Old Tam at Saffron Harbor',
    hint: 'South on the harbor road, or borrow the wind-cart by the stable.',
    target: () => px(69, 137.5) },
  { id: 'light-lighthouse', title: 'Gullspire Burning',
    task: 'Light the Gullspire Lantern',
    hint: 'West along the coast road — or sail, now Tam trusts you with the boat.',
    target: () => lanternAt('lighthouse') },
  { id: 'relics', title: 'Three Sleeping Embers',
    task: 'Gather the 3 ember relics',
    hint: 'The Sunken Court, the Grandmother Oak, the Petrel wreck. The map marks each.',
    target: (G) => {
      const left = RELICS.filter((r) => !G.relicsTaken.has(r.id));
      if (!left.length) return lanternAt('stones');
      return left.sort((a, b) =>
        Math.hypot(a.x - G.player.x, a.y - G.player.y) -
        Math.hypot(b.x - G.player.x, b.y - G.player.y))[0];
    } },
  { id: 'light-stones', title: 'Whisperpine Wakes',
    task: 'Light the Whisperpine Lantern',
    hint: 'North through the pines to the standing stones.',
    target: () => lanternAt('stones') },
  { id: 'frogmother', title: 'Manners for the Fen',
    task: 'Ask the Frogmother’s blessing in Frogmother Fen',
    hint: 'East past Tallow Fields, over the Mirror Lake bridge, then south.',
    target: () => px(154, 150) },
  { id: 'light-fen', title: 'A Gentle Flame',
    task: 'Light the Frogmother Lantern',
    hint: 'Mind the deep channels; the road planks are kindest.',
    target: () => lanternAt('fen') },
  { id: 'zafira', title: 'The Amber Road',
    task: 'Meet Zafira at the Amber Oasis',
    hint: 'From Thornkeep the east road runs to the oasis. The cart loves it.',
    target: () => px(201, 95.5) },
  { id: 'light-oasis', title: 'Water and Fire',
    task: 'Light the Amber Lantern',
    hint: 'Zafira’s waterskin keeps the desert honest. Shade restores you.',
    target: () => lanternAt('oasis') },
  { id: 'light-peak', title: 'The Pale Crown',
    task: 'Climb and light the Pale Crown Lantern',
    hint: 'The switchback path leaves Thornkeep north-east. Dress warm, walk steady.',
    target: () => lanternAt('peak') },
  { id: 'warden', title: 'The Last Warden',
    task: 'Report to Warden Cael at Thornkeep',
    hint: 'Six lanterns burn. The seventh has waited nine hundred years.',
    target: () => px(141, 66.5) },
  { id: 'light-great', title: 'The Great Lantern',
    task: 'Light the Great Lantern of Thornkeep',
    hint: 'In the castle court, south of the keep. Bring the dusk home.',
    target: () => lanternAt('great') },
  { id: 'done', title: 'Lanternmere, Lit',
    task: 'The vale is lit — roam free, bearer',
    hint: 'Shards, vistas and fast-travel shrines remain for the curious.',
    target: () => px(PLACES.village.x, PLACES.village.y) },
];

export function currentStage(G) { return QUEST_STAGES[G.questStage]; }
export function objectivePoint(G) { return currentStage(G).target(G); }

// Talking: quest conversations first, small talk otherwise. Returns
// { lines, effect } where effect names what main.js should apply.
export function talkTo(G, npc) {
  const stage = currentStage(G).id;
  if (npc.id === 'maera' && stage === 'meet-keeper') {
    return { effect: 'meet-keeper', lines: [
      'Maera: “So the vale sent me a bearer at last. Look east at dusk, child — the lanterns have gone dark, one by one, and the roads forget themselves.”',
      'Maera: “Take my oil and this lantern. Light Mallowbrook’s shrine first, north-east of the plaza. Then we will talk of letters and harbors.”',
    ] };
  }
  if (npc.id === 'maera' && stage === 'letter') {
    return { effect: null, lines: [
      'Maera: “The letter, bearer. Old Tam at Saffron Harbor, south road. He owes the vale a boat and me an apology.”',
    ] };
  }
  if (npc.id === 'fisher' && stage === 'letter') {
    return { effect: 'letter', lines: [
      'Tam: “Maera’s hand. Hm. ‘The lanterns, Tam. All of them.’ She never did learn small talk.”',
      'Tam: “Take the Petrel’s Sister, moored at the dock — F to board, mind the shallows. Light Gullspire for me, and the fog can go hang.”',
    ] };
  }
  if (npc.id === 'frogmother' && stage === 'frogmother') {
    return { effect: 'frogmother', lines: [
      'Frogmother: “A bearer with manners. Rare as dry socks. The fen lantern is yours to light, gentle now.”',
      'Frogmother: “Take my charm — the fen paths will hold your feet. And eat an apple before the climb east, you look peaky.”',
    ] };
  }
  if (npc.id === 'caravaneer' && stage === 'zafira') {
    return { effect: 'zafira', lines: [
      'Zafira: “Six caravans I have led past that dark shrine. Light it, and the Amber Road is a road again.”',
      'Zafira: “My waterskin, bearer. Desert heat drains the proud first. Rest in palm shade when your breath runs thin.”',
    ] };
  }
  if (npc.id === 'warden' && stage === 'warden') {
    return { effect: 'warden', lines: [
      'Cael: “Six lights on my horizon, bearer. I counted them twice, like a boy.”',
      'Cael: “The Great Lantern stands in the court below. Light it, and Thornkeep’s watch is done. I shall take that holiday.”',
    ] };
  }
  const lines = SMALL_TALK[npc.id] || ['“Fine day for the vale, bearer.”'];
  const line = lines[G.talkCount % lines.length];
  G.talkCount++;
  return { effect: null, lines: [`${npc.name}: “${line}”`] };
}

// Lighting a shrine: allowed when the story points at it, or any time
// for the first lantern of a free roam after the ending. Returns a
// result main.js turns into fanfare, toast and fast-travel unlock.
export function lightLantern(G, lanternId) {
  const stage = currentStage(G).id;
  const wanted = {
    'light-village': 'village', 'light-lighthouse': 'lighthouse',
    'light-stones': 'stones', 'light-fen': 'fen',
    'light-oasis': 'oasis', 'light-peak': 'peak', 'light-great': 'great',
  }[stage];
  if (G.lit.has(lanternId)) return { ok: false, reason: 'already' };
  if (wanted !== lanternId) {
    const name = LANTERNS.find((l) => l.id === lanternId).name;
    return { ok: false, reason: 'not-yet', lines: [
      `The ${name} is cold and patient. The vale has an order to these things — follow your task, bearer.`,
    ] };
  }
  G.lit.add(lanternId);
  G.questStage++;
  const name = LANTERNS.find((l) => l.id === lanternId).name;
  const after = {
    village: 'Maera presses a sealed letter into your hand. “Saffron Harbor. Old Tam. South road — the cart by the stable is yours to borrow.”',
    lighthouse: 'Gullspire sweeps the fog away. Somewhere below, Tam is laughing into his beard.',
    stones: 'The stones hum a low, pleased note. The pines lean in to listen.',
    fen: 'Fireflies rise from the fen in a slow green tide. The Frogmother approves.',
    oasis: 'The Amber Lantern blooms gold. Zafira’s caravan bells answer from the palms.',
    peak: 'From the Pale Crown, six lights answer yours across the whole vale.',
    great: 'The Great Lantern catches — and every road in Lanternmere remembers itself.',
  }[lanternId];
  return { ok: true, name, lines: [after], finished: lanternId === 'great' };
}

// Applying the effects talkTo names: inventory, unlocks, stage steps.
export function applyTalkEffect(G, effect) {
  if (!effect) return null;
  if (effect === 'meet-keeper') {
    G.flags.hasOil = true;
    G.questStage++;
    return 'Received the Keeper’s Lantern and a flask of lantern oil.';
  }
  if (effect === 'letter') {
    G.flags.boatUnlocked = true;
    G.questStage++;
    return 'Old Tam lends you the sailboat Petrel’s Sister (F at the dock).';
  }
  if (effect === 'frogmother') {
    G.flags.fenCharm = true;
    G.inv.apples += 2;
    G.questStage++;
    return 'Received the Frogmother’s charm and 2 apples (Q to eat).';
  }
  if (effect === 'zafira') {
    G.flags.waterskin = true;
    G.questStage++;
    return 'Received Zafira’s waterskin — desert heat drains you far less.';
  }
  if (effect === 'warden') {
    G.questStage++;
    return 'Warden Cael salutes you. The Great Lantern waits in the court.';
  }
  return null;
}
