# Build log — Starforge Duel

Built fresh inside the competition window: the round opened
2026-12-18 08:00 Asia/Shanghai (00:00 UTC) and this entry was designed,
written, play-tested and screenshotted after that, in one session.
No earlier game's code was reused; `vendor/makefun-game.ts` is the
official make.fun kit library copied unchanged, as the rules require.

## What was built

- `game/index.html` — title, table, victory/defeat and help screens
- `game/style.css` — starlit forge table, card faces, arena, animations
- `game/cards.js` — 18 original cards across four elements
  (Ember / Tide / Thorn / Star) and the 30-card deck recipe
- `game/sound.js` — synthesized WebAudio effects, no audio files
- `game/game.js` — seeded shuffle, Resonance chaining, turn flow,
  greedy rival AI with three difficulties, rendering, keyboard + mouse
- `main.ts` — copies `game/` + `screenshots/` to the output directory
  and writes `dossier.json` with the vendored kit library
- `LICENSE` — MIT

The hook is open hands: both duelists' cards are always face-up, so the
game is pure tactics with no hidden information. Chaining one element
builds Resonance (+2 power per link).

## Verification (headless Chromium, real clicks and keys)

- All four screenshots are real renders of the game's own code at
  1280×800: table with both hands face-up (costs, values and elements
  readable, HP/shield/score visible), title, victory, defeat.
- Full playthrough by automated clicks reached the DEFEAT screen
  (7 rounds, no page errors); after a balance pass (player 34 HP and
  4 energy vs the Warden's 3) a smarter automated line reached VICTORY
  on Novice in 4 rounds with a ×3 Resonance chain.
- Keyboard verified: number keys play cards, Space ends the turn,
  H toggles help, Enter restarts from the end screen.
- `node main.ts` with `MAKEFUN_OUTPUT_DIR` writes a valid dossier;
  the kit's own pre-submit check was run before submitting.
- No network requests: plain static files, playable from `file://`.
