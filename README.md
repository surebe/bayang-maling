# BAYANG MALING — Your Shadow Steals the Guards' Eyes

[![make.fun bounty](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)
[![rank](https://make.fun/badge/best-stealth-game-20261216-1200/surebe/bayang-maling/rank.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)
[![reward](https://make.fun/badge/best-stealth-game-20261216-1200/surebe/bayang-maling/reward.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)

Entry for the make.fun bounty **best-stealth-game-20261216-1200**:
https://make.fun/bounty/best-stealth-game-20261216-1200

A top-down stealth game with one signature trick: **detach your own
shadow and let it walk — every guard who sees it stares at the shadow
instead of you**, while you slip behind them to steal the prize and
reach the exit unseen.

- **12 missions** across 4 districts (Pasar Malam, Pelabuhan,
  Kuil Bulan, Benteng Senja)
- **6 gadgets**: Shadow Decoy (SPACE), Coin Toss (Q), Smoke Pellet (F),
  Douse Lamp (E), Silent Boots, Moon Cloak
- **5 kinds of guard**: Patrol, Sentry, Dog (smells through cover),
  Camera (sweeping cone), Captain
- Vision cones with real line-of-sight, a detection eye that fills and
  drains so near misses can be recovered, lantern light that betrays
  you, bushes and crates for cover, loose gems, Ghost S/A/B/C ratings,
  and an upgrade shop between heists

## Play

Static files, no build step, no network. Serve `game/` with any static
server (or `node serve.ts`) and open it in a desktop browser.

Controls: WASD/arrows move · SHIFT sneak · SPACE shadow decoy ·
Q coin to mouse · F smoke · E steal/douse/exit · R retry · M map · H help

## Layout

- `game/` — the playable game (`index.html` + `src/*.js`, one job per file)
- `screenshots/` — 4 real renders of the game
- `main.ts` + `vendor/makefun-game.ts` — hands the entry in (dossier)
