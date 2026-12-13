# 🎣 Tidebell Pier

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/haozetw-afk/makefun-tidebell-pier/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/haozetw-afk/makefun-tidebell-pier/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An entry for the make.fun bounty
[**Make the best fishing game**](https://make.fun/bounty/best-fishing-game-20261213-1200)
(`best-fishing-game-20261213-1200`).

One day on a harbour pier, from the 06:00 first light to the 22:00 bell.
You are the keeper of Tidebell Pier: cast into three spots, read the bobber,
fight what bites, sell it, and try to make the day worth **500 coins**
before the bell rings it shut. Coins, gear and your species logbook carry
into the next day.

![Dusk at the tide bell buoy: a tuna on a singing line](screenshots/1-reel.jpg)
![Charging a cast into the kelp rocks](screenshots/2-cast.jpg)

## How to play

One button does the fishing — **SPACE** or the **mouse** (touch works too):

- **Cast:** hold to charge, release to throw. Power chooses the depth band —
  shallows, mid-water or deep — and a ghost ring shows where it will land.
- **Wait:** nibbles make the bobber twitch; ignore them. When it *dives*
  with a splash, strike at once. A perfect hook starts a value combo.
- **Fight:** hold to reel (the fish comes closer, line tension climbs),
  release to ease off — above all when the fish **surges**. Tension at
  100% snaps the line; leaving it slack too long shakes the hook.
- **Read the water:** spot (`1`/`2`/`3`), depth band and the hour decide
  what bites. Dawn pike in the kelp, noon seahorses, dusk lanternfish in
  the deep, eels after dark, and something old by the bell at night.
- **Shop & log (`B`):** rods that cast farther and reel faster, lines that
  hold bigger fish, bait (`Q`) that bites faster or tempts rarities — and
  the day's catch log with what it was all worth.
- `H` help · `P` pause · `M` mute. The harbour bell rings noon, dusk and
  close; the sky, sun and lantern follow the clock.

Twelve species across three spots, each with its own depth band, feeding
hours, weight, price per kilo and fight. Every sound — cast, plip, bite,
surge, the bell — is synthesised with WebAudio; there are no assets.

## Run it

Static files, no build step, no network:

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

or open `game/index.html` through any static file server.
Add `?seed=<number>` to replay the same day; screenshot scenes live at
`?shot=reel|cast|catch|shop&seed=7` (see `shots.json`).

## Layout

- `game/index.html` — the page; everything it loads is under `game/`.
- `game/src/config.js` — spots, species, bait, rods, lines: the balance tables.
- `game/src/world.js` — the day: casting, the bite, the fight, shop, log, clock.
- `game/src/render.js` — canvas drawing: sky by the hour, water, pier, fish, HUD.
- `game/src/input.js` — keyboard, mouse and touch; one button fishes.
- `game/src/audio.js` — synthesised WebAudio effects and the harbour bell.
- `game/src/rng.js` — seeded randomness so a day replays exactly.
- `game/src/shots.js` — deterministic screenshot scenes.
- `game/src/main.js` — wiring and the frame loop.
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — 1-reel (cover), 2-cast, 3-catch, 4-shop.

## License

MIT — see [LICENSE](LICENSE).
