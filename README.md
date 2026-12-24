# Lanternmere — An Open Vale

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)](https://make.fun/c/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/suchonamehzabin8-maker/best-open-world-game-20261224-0000/rank.svg?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)](https://make.fun/c/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/suchonamehzabin8-maker/best-open-world-game-20261224-0000/reward.svg?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)](https://make.fun/c/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world game in plain canvas and ES modules — no
libraries, no assets, no network. The seven lanterns of the vale have
gone dark and the roads are forgetting themselves. You are the bearer:
cross the island of Lanternmere on foot, by sailboat and by wind-cart,
and light them all.

## The island

One hand-grown island (260×190 tiles) with a painted terrain, a road
network, and sixteen named places: Mallowbrook Village, Saffron Harbor,
Gullspire Light, Barleycorn Windmill, Tallow Fields, the Grandmother
Oak, the Whisperpine Stones, the Sunken Court, Thornkeep, Mirror Lake,
Frogmother Fen, the Amber Oasis, the Amber Wastes, the Pale Crown,
Smuggler's Cove and Firefly Hollow. Biomes run from coast and meadow
through pine forest, swamp and desert to a snow peak, each with its own
weather, wildlife and ground speed — roads are quick, fen and sand are
not, and the shortcuts hide 24 ember shards.

## The errand

A quest chain pulls you across the whole map: carry the Keeper's
letter to the harbor, earn the sailboat *Petrel's Sister*, gather three
ember relics from old places, ask the Frogmother's blessing, cross the
Amber Wastes with Zafira's waterskin, climb the Pale Crown switchback,
and light the Great Lantern of Thornkeep. Lit lanterns become
fast-travel shrines on the parchment map. Villagers, a miller, a
caravaneer and a warden talk, wander and remember the story; deer,
sheep, foxes, rabbits, crabs and gulls go about their day.

Systems along the way: stamina and health, apples, a satchel, a
compass, a minimap with a dashed route, a full map with labels and
legend, a journal, waypoints, discoveries, a day/night cycle with
dusk, stars and aurora, rain/snow/sand weather, fireflies, and a
procedural WebAudio soundscape (pad chords, birdsong, crickets, wind
and water) with a mute key. A completion screen grades the journey.

## Controls

| Key | Action |
| --- | --- |
| W A S D / Arrows | Walk the vale (or hold the mouse) |
| Shift | Run (stamina) |
| E | Talk, light, gather |
| F | Board / leave the boat and wind-cart |
| M | Map of Lanternmere (click a lit shrine to travel) |
| J | Journal — task, lanterns, discoveries |
| Q | Eat an apple |
| Space | Hop |
| Mouse | Click ground to set a waypoint · wheel zooms |
| Esc / P | Pause |
| N | Sound on / off |

## Running it

Serve `game/` with any static server, or from this repository:

```sh
node serve.ts        # then open http://localhost:8080
```

To hand the entry in (copies `game/` and `screenshots/` out and writes
the dossier):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are staged from real gameplay moments with `?shot=cover`,
`?shot=map`, `?shot=boat` and `?shot=peak` (see `shots.json` and
`game/src/shots.js`).

## Source layout

One clear job per file under `game/src/`:

- `config.js` — world size, palette, place names, tuning
- `random.js` — seeded randomness and value noise
- `world.js` — grows the island: elevation, biomes, roads, props, collision
- `structures.js` — paints trees, cottages, lighthouse, windmill, castle, shrines
- `actors.js` — paints the bearer, villagers, wildlife, boat and cart
- `npcs.js` — who lives in the vale, where they wander, what they say
- `quests.js` — the seven-lantern story chain and its dialogue
- `render.js` — terrain pre-render, the frame, light and weather
- `hud.js` — quest tracker, compass, minimap, vitals, satchel, dialogue
- `map.js` — parchment map, journal, title/pause/completion screens
- `audio.js` — synthesized soundscape, no audio files
- `input.js` — keyboard and mouse as intentions
- `shots.js` — screenshot staging
- `main.js` — state, the loop, movement, vehicles, interaction

MIT licensed; see `LICENSE`.
