# Lantern Ledger Lake

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/nimonandang15/lantern-ledger-lake/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/nimonandang15/lantern-ledger-lake/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A dawn-to-dusk fishing game at a lantern-lit mountain lake, built for the
make.fun best-fishing-game bounty. Three festival days, four fishing spots,
eighteen species, and one ledger that remembers every catch.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step.

- **Aim** with the mouse; **hold and release** (mouse or Space) to cast.
  Longer holds cast farther and deeper.
- Watch the bobber. A nibble is a tease; when it plunges with a **!**,
  click to set the hook.
- **Hold to reel, release to give line.** Fish burst and shake; reeling
  through a burst drives the tension meter into the red and can snap the
  line, while slack line for too long lets the fish shake free.
- Keys **1–4** change spot (reed shallows, lantern pier, deep drop-off,
  misty inlet), **Q/E** change lure, **B** opens the dock shop, **L** opens
  the catch ledger, **M** mutes.
- Species care about spot, depth, lure, weather, and the hour: dawn risers,
  midday cruisers, dusk hunters, and a few things that only bite by lantern
  light. Sell the day's catch, buy better rods and lures, and try to earn
  the festival target — or land the Moonledger Carp — before the third dusk.

## What's inside

- `game/src/species-catalog.js` — 18 species with rarity, weight, price,
  depth, hours, colours, and flavour.
- `game/src/spots-and-weather.js` — four spots, weather, the day clock's sky.
- `game/src/cast-and-bite.js` / `tension-fight.js` — casting, bite timing,
  and the reel-versus-burst fight.
- `game/src/lake-render.js` / `fish-render.js` — the painted lake and
  species-shaped fish, all canvas-drawn.
- `game/src/tackle-shop.js`, `catch-log-ledger.js`, `hud-panels.js` — the
  dock shop, the ledger, and every panel the screenshots show.
- `game/src/sound-synth.js` — WebAudio-synthesised cast, plip, bite, reel,
  splash, and coin sounds. No audio files.
- `screenshots/` — four real renders: the golden-hour fight (cover), a dawn
  cast, the catch ledger, and the dock shop.

`node main.ts` copies `game/` and `screenshots/` to the output directory
(`MAKEFUN_OUTPUT_DIR` outside the grader) and writes `dossier.json`.
