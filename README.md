# makefun-fishing-20261213

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/aurahyper0-bit/makefun-fishing-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/aurahyper0-bit/makefun-fishing-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Amber Tide — Lombok Pier Fishing.** Three sunset shifts on a lantern-lit
pier under the volcano. Pick your spot (shallows, coral reef, deep drop),
charge a cast and let it fly, watch a fish circle your bait in the teal
cross-section below the waterline, strike on the **!**, then haul it in:
hold to reel, but tension climbs while you hold and a surging fish can snap
the line — or shake free if you give it slack. Ten original species from
Senja Sardine to the legendary Pearl Koi and Golden Mahi, each with its own
silhouette, rarity, weight and shop price. Landed fish fill your creel and
the day's catch log; sell them at the pier shop and buy a better rod, silk
line, glow lure and a bigger creel. Earn each day's coin goal before the
sun sets — three days running wins the pier.

## Run it

Open `game/index.html` in a desktop browser, or serve the `game/` folder
with any static server. No network, no build step, no libraries — vanilla
JavaScript modules and canvas, with sounds synthesized by WebAudio.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library.

## Controls

- Hold SPACE / mouse — charge cast, release to throw; hold to reel
- SPACE / click on the **!** — strike and hook the fish
- A / D or click a sign — fishing spot (shallows / reef / deep drop)
- B — pier shop (sell the creel, buy upgrades with 1–4, S sells)
- Enter — start / next day · P — pause · M — sound · H — help · R — restart day

---

<sub>Entered on [make.fun](https://make.fun/?ref=f1prcb7t&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
