# When the Mountain Calls: The ASCII Roguelike

[![When the Mountain Calls](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![Rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/ichwann12/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![Reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/ichwann12/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original browser ASCII roguelike: one adventurer `@` crosses a seeded mountain
pass of nine connected regions, one keyboard turn at a time.

- **Seeded pass** — `?seed=N` builds the same nine regions, quest and rolls every
  time. Each seed sets exactly one quest: recover the Sun Relic, break the Grey
  Curse, or drive out the Great Beast — always with a true clue naming the real
  region.
- **Gear gates danger** — Torch (region 2), Rope (region 3), Lantern (region 4)
  and Crampons (region 6) open cliffs `^`, dark caves `*` and ice bridges `=`.
  Without the gear, the way onward is closed.
- **Real tactical encounters** — a beast blocking a narrow path offers four
  choices with stated costs: Fight (65% win, lose 1 HP; lose, lose 3 HP),
  Sneak (55% slip by; spotted, lose 2 HP), Use Torch (safe, costs 1 torch) or
  Retreat (safe, the beast stays). No choice is free; no choice is always right.
- **The pass changes** — once the quest is done and you turn back, rockfall
  seals the old road and a new gap opens higher up.
- **Death ends the run** — the end screen reports the outcome, region reached,
  turns, kills and gear. Finish the quest and walk home to region 1 to win.

## Play

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome — no network request, no build step:

```sh
node serve.ts
# open http://localhost:8080
```

Arrows / WASD move (1 turn), `E` re-reads the clue, `1-4` answer an encounter,
`R` restarts the run, `N` rolls a new seed.

## Source layout

- `game/src/config.js` — tuning, names, palette
- `game/src/rng.js` — seeded RNG (mulberry32)
- `game/src/quest.js` — the seed's one quest and its true clue
- `game/src/gear.js` — gear and the dangers each piece opens
- `game/src/world.js` — the nine regions, movement, hazards, the changed pass
- `game/src/encounter.js` — ordinary encounters and their four choices
- `game/src/render.js` — canvas drawing: map, side panel, encounter, end screen
- `game/src/input.js` — keyboard input
- `game/src/shots.js` — screenshot staging (real rules, deterministic autopilot)
- `game/src/main.js` — boot and the paint loop

All art is drawn in ASCII by the game itself; no external assets.
