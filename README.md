# 🪜 Rung &amp; Riddle

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/iosai2035/word-game-20261202/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/iosai2035/word-game-20261202/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A complete, original word-ladder game that plays offline in a desktop browser
from its own files. Climb three little story ladders — **COLD → WARM**,
**DARK → DAWN**, **SEED → TREE** — changing exactly one letter at a time.

**Play it:** `node serve.ts`, then open http://localhost:8080 — no build step,
no install, no network needed.

## The twist

Every rung is a **riddle**. Each step up the ladder must be a real word that
changes exactly **one letter** — and the riddle on screen tells you which word
the ladder wants next. Follow the riddles to hit par (5 steps a ladder);
wander off them if you dare, but only the target word finishes a ladder.
The letter you changed lights up gold on the rung you just left, and the
target word itself is never shown — only its riddle.

## How to play

- **Type** a four-letter word with the keyboard or click the on-screen
  letters, then press **ENTER** to climb.
- A guess must be a real word in the game's own word list and change exactly
  one letter from the word you stand on. A rejected guess says why out loud:
  not a word, or too many letters changed.
- **SPACE** spends a hint (−25 points, 3 per ladder) and reveals the first
  letter of the next rung.
- Score: **500 per ladder + 100 per step under par + a time bonus − hints**.
  Finish all three ladders to see your journey complete. A ladder finished
  in 4 steps (par 5) in 30 seconds with no hints scores 780 points.

## Controls

| Key / mouse | Action |
|---|---|
| A–Z, or click a letter | Type a letter |
| ENTER, or click ENTER | Climb with the typed word |
| Backspace, or click DELETE | Erase a letter |
| SPACE, or click HINT | Spend a hint |
| ESC, or click Restart | Start over from the title |
| Click 🔊 Sound | Sound on / off |
| Click START / NEXT LADDER | Begin, or move to the next ladder |

## Screenshots

The three screenshots under `screenshots/` are real renders of this game's own
code, taken in headless Chrome at 1280×720 from the game's deterministic scene
staging (`game/src/shots.js`, `?shot=…&seed=1`):

1. **1-start.jpg** — the title and how-to screen: the twist, the rules and the
   controls on one panel.
2. **2-play.jpg** — mid-play on ladder two: two rungs climbed, a hint spent,
   the next word half-typed, and the riddle for the next rung.
3. **3-end.jpg** — the journey complete: all three finished chains and the
   total score.

## Tech notes

- Plain static files under `game/` — no build step, no library, no network
  request. Every script, image, sound and font is a file under `game/` or a
  `data:` URI (there are no images or fonts at all: all art is drawn on
  canvas, and all sound is synthesised with WebAudio).
- The word list and the three ladder chains are the game's own, written by
  hand for this entry and checked by code: every chain step changes exactly
  one letter and every step is a real word in the list.
- Source is split into one file per job: `config.js` (tuning), `words.js`
  (the word list and ladders), `ladder.js` (rules, hints, scoring),
  `input.js` (keyboard and mouse), `sound.js` (synth sounds), `render.js`
  (all drawing), `shots.js` (screenshot scenes), `main.js` (boot and the
  game loop).
- `main.ts` (Node 22, standard library only) copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json` with
  `vendor/makefun-game.ts`.
- Play it locally: `node serve.ts`, then open http://localhost:8080.

## License

MIT — see [LICENSE](LICENSE).
