# Lantern Tide

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/bbb2b/lantern-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/bbb2b/lantern-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An original dusk fishing game built for the
[make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).
One dock, three spots, nine hand-painted species, and a whole evening of fish.
The lake, angler and every fish are original gouache-style art generated for
this game and shipped as local files — no network, no build step.

![Lantern Tide cover](screenshots/1-cover.jpg)

## Play

Open `game/index.html` in a desktop browser — it plays fully offline from
static files, no build step and no network. Or serve it:

```sh
node serve.ts   # http://localhost:8080
```

- **Aim** with the mouse, **hold** mouse or Space to charge the cast, **release** to throw.
- **Q / E** (or the mouse wheel) sets bait depth — shallows, midwater or deep.
  Species feed at their own depth, so where the bait hangs decides what can bite.
- Watch the bobber: nibble rings are warnings. When it plunges and **!** flashes,
  click to hook — in the first heartbeat for a **perfect hook** (+15% value).
- **Hold** to reel, release to give line. Keep tension in the green band, lean
  with **A / D** against the fish's run, and ease off when it **leaps**.
  Red tension snaps the line; slack lets it shake free.
- Keys **1 2 3** change spot, **B** cycles bait, **H** help, **M** mute.

## Depth

- **Three spots** — Reed Shallows, Pine Deep and Lantern Cove — with different
  depths, cast ranges and species mixes.
- **The hour and weather matter**: trout feed at dawn, the lantern eel and
  pearl koi rise at night, rain speeds bites, fog stirs the rare ones.
- **Four baits** (worm, sweet corn, glow grub, a reusable silver lure) change
  what bites and how fast.
- **A catch log, species album and dock shop**: every fish is weighed, measured,
  classed (Small to Trophy), checked against your personal record and logged;
  undiscovered species wait as silhouettes. Sell the day's catch, upgrade
  rod, reel and line.
- **Combos**: land fish back to back and each one is worth more.
- **The market board**: the dock buyer craves one species a day and pays
  35–70% extra for it, so the board steers where and how deep you fish.
- **Journal stamps**: trophy, combo, album and perfect-hook honours inked
  into the log as you earn them.
- **The Lantern Leviathan**: a legendary ninth species that only stirs deep
  at Lantern Cove after dark, glow grub on the hook — if your line holds.
- **Day quests**, ambient water and cricket sound, and a day summary keep a
  reason to fish one more dusk.

## Layout

- `game/` — the playable static game (`index.html`, `styles.css`, `assets/`
  painted lake/angler/fish/icons, `src/*.js` one job per file: config, state, fish,
  assets, rendering, effects, input, UI, audio)
- `tools/process-assets.py` / `tools/process-assets-v3.py` — key and slice the painted sprite sheets
- `screenshots/` — four real browser renders of the game
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` with `vendor/makefun-game.ts`

## License

MIT — see [LICENSE](LICENSE).
