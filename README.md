# aurora-mail-run

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/irawananis3-pixel/aurora-mail-run/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/irawananis3-pixel/aurora-mail-run/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Aurora Mail Run** — seven fjord villages are waiting for their Christmas
post. Fly the red ski-plane up the frozen Svalfjord under a breathing aurora,
thread seven amber mail beacons, drop parcels to the three lit villages that
are waiting (B), then grease the landing on lantern-lit ice runway 18. Chase
view and a lit-instrument cockpit with six working gauges, a compass tape,
speed and altitude tapes, a live fjord minimap, katabatic gust warnings,
stall and pull-up alarms, blowing snow, a sweeping lighthouse beam and
synthesised engine audio. The whole fjord — glacier walls, pine forests,
shore villages with white churches, the frozen lake — is drawn from one
analytic heightfield that also drives collision and landing checks, so the
terrain you see is the terrain you can hit. Plain static files, no network,
no libraries; keyboard and mouse.

## Fly it

```sh
node serve.ts
# open http://localhost:8080
```

Controls: arrow keys or WASD bank and pitch (pull ↓ to climb), mouse steers,
Shift/Ctrl or the wheel sets throttle, Space boosts, B drops a parcel,
C toggles the cockpit, P pauses, M mutes, R restarts.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library in `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=38a0yaed&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
