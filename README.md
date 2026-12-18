# Starforge Duel — an open-hand card duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/jiayil390-lang/starforge-duel-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/jiayil390-lang/starforge-duel-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A complete, original card game for the
[make.fun](https://make.fun/c/best-card-game-20261218-0000)
"Make the best card game" bounty. You are the Starforger 🦊; across the
table sits the Warden of the Hollow Star 🦉. **Both hands lie face-up** —
there is no hidden information at all, so every turn is pure tactics:
you can see the Warden's lethal Nova coming and decide whether to race,
shield up, or heal through it.

## How it plays

- **Energy ⚡** — 4 per turn for you, 3 for the Warden; each card's cost is the gold gem on its corner.
- **Four elements** — 🔥 Ember (damage), 🌊 Tide (shield & healing),
  🌿 Thorn (balanced), ✨ Star (draw & swing turns). 18 original cards,
  30-card decks, hands refilled to 5 each turn.
- **Resonance** — chain cards of one element in a row and each link adds
  +2 power to the next card's damage, shield or healing. The pips in the
  arena track your chain; resonant cards in hand glow.
- **Shield 🛡️** absorbs damage before HP and persists until broken.
- **Three difficulties** — Novice (24 HP, careless), Adept (30 HP, greedy),
  Master (36 HP, ruthless). The rival AI values lethal, shield, healing
  and chain-keeping, and plays its whole turn in front of you.
- **Score** for damage through shield, chip damage, surviving HP and the
  win itself; victory and defeat screens tally damage dealt, best
  Resonance chain and rounds.
- **Sound** — synthesized WebAudio chimes per element (mutable, `M`),
  floating damage numbers, screen shake on heavy hits.
- **Controls** — click a card or press `1`–`7`; `Space`/`E` ends the
  turn; `H` help, `R` restart, `Enter` starts. Mouse and keyboard both
  play the whole game.

No frameworks, no images, no network requests: it plays offline from
`file://` in a desktop browser. `?seed=<n>` deals a reproducible duel.

## Source layout

- `game/index.html` — title, table, end and help screens
- `game/style.css` — starlit forge table, cards, arena, animations
- `game/cards.js` — the 18-card pool, elements and deck recipe
- `game/sound.js` — WebAudio sound effects, no audio files
- `game/game.js` — state, Resonance, turn flow, rival AI, rendering
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the
  output and writes `dossier.json` via `vendor/makefun-game.ts`
  (the official make.fun kit library, copied unchanged)

## Run it

Open `game/index.html` in desktop Chrome, or serve the folder:

```sh
python3 -m http.server --directory game 8080
# then visit http://localhost:8080
```

Build the hand-in dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
