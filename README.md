# fighting-game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/yitong070601-glitch/fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/yitong070601-glitch/fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Ember Fist （烈焰拳） is a two-player fighting game for the desktop browser: two fighters share one screen, with health and energy bars, a 60-second round timer, and a best-of-three match. Each fighter has a jab, heavy punch, kick and a meter-powered special, every move with its own reach, damage, startup and knockback; blocking chips only 1 HP. Zero network requests, zero dependencies — plain static files and a canvas.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 (or open `game/index.html` directly — no build step).

## Controls

- Player 1 （烈焰凯）: A/D move, W jump, S block, F jab, G heavy, H kick, Shift special (full meter)
- Player 2 （寒霜雪）: ←/→ move, ↑ jump, ↓ block, K jab, L heavy, ; kick, Enter special (full meter)
- Enter starts, R restarts the match, Esc returns to the title. The on-screen buttons are clickable too.

## Moves

| Move | Damage | Range | Notes |
| --- | --- | --- | --- |
| 轻拳 Jab | 5 | 78 | Fast, builds 8 meter |
| 重拳 Heavy | 11 | 88 | Slow, heavy knockback |
| 飞踢 Kick | 8 | 105 | Longest normal reach |
| 必杀 Special | 24 | 132 | Needs a full energy meter |

Energy builds when you land hits and when you take them. First to 2 round wins takes the match; a round ends by KO or on time (higher HP wins, equal HP replays the round).

---

<sub>Entered on [make.fun](https://make.fun/?ref=17b4dpbb&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
