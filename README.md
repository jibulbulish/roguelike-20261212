# roguelike-20261212

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/jibulbulish/roguelike-20261212/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/jibulbulish/roguelike-20261212/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# Kettle & Cinders — a storm-tea roguelike deckbuilder

You are **Wren**, travelling storm-tea apothecary. Grumpy weather spirits have
flooded the floating market road. Brew battle-teas from your deck, choose your
route room by room, and face **Baron von Downpour** at the end of the road.

A complete, original roguelike deckbuilder that runs offline in a desktop
browser from static files — no build step, no network requests, no external
assets. All art is inline SVG drawn in code; all sound is WebAudio-synthesised.

## Play

```sh
node serve.ts          # then open http://localhost:8080
```

Or serve `game/` with any static file server and open `game/index.html`.

- **Mouse:** click a card, then click a spirit. Click glowing map rooms.
- **Keyboard:** `1`–`9` select/play a card, `Space`/`E` end turn,
  `Esc` cancel/pause, `M` mute, `Enter` start.
- Same seed = same road, same shuffles, same spirits. The seed is shown on
  the title screen and the end screen.

## What's in the run (~15–25 minutes)

- **Branching map:** 7 rows × 4 lanes of battles, elites, events, rest stops,
  a shop and treasure, every path ending at the boss. A mini-map strip in the
  HUD always shows the road ahead.
- **Combat:** 3 energy/turn, 5-card hands, draw/discard/exhaust piles, deck
  viewer, and an intent badge over every spirit showing its exact next move.
- **30+ cards** (attack/skill/power, costs 0–3, all upgradeable) with Block,
  Vulnerable, Weak, Burn, Frail, Strength, Dexterity, multi-hit, AoE, draw,
  energy, healing, exhaust and persistent powers.
- **10 weather spirits** including 2 elites and a two-phase boss who summons
  help and shuffles Soggy Leaves into your deck.
- **8 relics, 3 potions, 5 events**, card rewards (choose 1 of 3 or skip),
  rest (heal or upgrade), shop (cards/relic/potion/soup/card removal),
  treasure, score + rank on the win/death screens, pause and mute.

## Source layout (`game/src/`)

| File | Job |
| --- | --- |
| `rng.js` | Deterministic seeded RNG (mulberry32) |
| `data.js` | Cards, spirits, relics, potions, events — pure data |
| `state.js` | Run state, branching map generation, rewards |
| `combat.js` | Turn engine: play cards, intents, statuses, boss phases |
| `art.js` | Inline-SVG characters (apothecary, kettle cart, spirits) |
| `audio.js` | WebAudio synth sound effects, mute |
| `render.js` | Every screen as HTML: title, map, combat, shop, … |
| `main.js` | Screen flow, mouse/keyboard input, screenshot scenes |
| `style.css` | Bright parchment/teal/coral look, thumbnail-readable cards |

Screenshot scenes are deterministic: `?shot=cover|map|reward|boss&seed=7`
stages real game state through the real rules for each render.

## Hand in

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts   # copies game/ + screenshots/, writes dossier.json
```

MIT licensed — see `LICENSE`. `vendor/makefun-game.ts` is the make.fun kit
library, copied unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=b3dk6mxs&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
