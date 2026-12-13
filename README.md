# Lantern Tide

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/bbb2b/lantern-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/bbb2b/lantern-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An original dusk fishing game built for the
[make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).
One dock, three spots, eight species, and a whole evening of fish.

![Lantern Tide cover](screenshots/1-cover.jpg)

## Play

Open `game/index.html` in a desktop browser — it plays fully offline from
static files, no build step and no network. Or serve it:

```sh
node serve.ts   # http://localhost:8080
```

- **Aim** with the mouse, **hold** mouse or Space to charge the cast, **release** to throw.
- Watch the bobber: nibble rings are warnings. When it plunges and **!** flashes, click to hook.
- **Hold** to reel, release to give line. Keep tension in the green band and lean
  with **A / D** against the fish's run. Red tension snaps the line; slack lets it shake free.
- Keys **1 2 3** change spot, **B** cycles bait, **H** help, **M** mute.

## Depth

- **Three spots** — Reed Shallows, Pine Deep and Lantern Cove — with different
  depths, cast ranges and species mixes.
- **The hour and weather matter**: trout feed at dawn, the lantern eel and
  pearl koi rise at night, rain speeds bites, fog stirs the rare ones.
- **Four baits** (worm, sweet corn, glow grub, a reusable silver lure) change
  what bites and how fast.
- **A catch log and dock shop**: every fish is weighed, valued and logged;
  sell the day's catch and upgrade rod, reel and line.
- **Day quests** and a day summary keep a reason to fish one more dusk.

## Layout

- `game/` — the playable static game (`index.html`, `styles.css`, `src/*.js`,
  one job per file: config, state, fish, rendering, effects, input, UI, audio)
- `screenshots/` — four real browser renders of the game
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` with `vendor/makefun-game.ts`

## License

MIT — see [LICENSE](LICENSE).
