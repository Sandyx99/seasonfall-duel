# Seasonfall Duel — a card game of four seasons

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Sandyx99/seasonfall-duel/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Sandyx99/seasonfall-duel/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

Built for the [make.fun](https://make.fun) best card game bounty.

Win the three lanes — the Grove, the Ford and the Cinder. Every turn your sap
grows; spend it on champions and tricks from four suits:

- 🔥 **Ember** scorches 🌿 **Thorn**, Thorn drinks 💧 **Tide**, Tide quenches
  Ember (+2 damage when a champion strikes a suit it beats), and ☀️ **Gilt**
  harmonises with everything.
- **Harmony:** the second card of a suit in one turn sings — champions enter
  +1 ATK / +1 HP, tricks draw you a card.
- Champions clash lane by lane; an unopposed champion storms through and hits
  the duelist behind the lane. First life total to zero loses.
- Choose a patron relic, then climb a ladder of three rivals who telegraph
  their intent so you can read and counter them.

## Play

Serve `game/` with any static server and open `index.html`, or:

```sh
node serve.ts
```

Mouse: click a card, then a lane; tricks resolve on click.
Keyboard: `1`–`7` pick a card, `Q`/`W`/`E` play it to a lane, `Space` ends
the turn, `M` toggles sound, `Enter` starts. No network requests, no build
step, synthesized sound only.

## Layout

- `game/index.html` + `game/src/` — the game: `cards.js` (the pool),
  `engine.js` (rules and rival AI), `render.js` (the table), `audio.js`
  (synthesized sound), `main.js` (input and screens), `styles.css`.
- `main.ts` — the hand-in program; copies `game/` and `screenshots/` out and
  writes `dossier.json` with the kit's `vendor/makefun-game.ts`.
- `screenshots/` — real renders of the game (duel, title, victory, defeat).

MIT licensed; see `LICENSE`.
