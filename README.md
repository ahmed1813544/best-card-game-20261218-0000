# Ember Sigils

[![Ember Sigils](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![Rank](https://make.fun/badge/best-card-game-20261218-0000/ahmed1813544/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![Reward](https://make.fun/badge/best-card-game-20261218-0000/ahmed1813544/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A duel of sigil cards, played against the Warden in your desktop browser — no
network, no build step. Open `game/index.html` and play.

## How it plays

You and the Warden each have 30 life. Every turn you gain ember (up to 10) and
draw two cards. Cards belong to one of four suits, each with its own colour,
shape and job:

- **Flame ▲** — burns the Warden for its value.
- **Tide ●** — mends your own life.
- **Thorn ◆** — stings now and poisons the Warden for the same amount next turn.
- **Stone ■** — raises shield that blocks incoming damage.

Two rules turn each hand into a decision:

- **Sigil Surge** — play two cards of the same suit in one turn and the second
  hits double.
- **Triad** — play three different suits in one turn and gain +1 ember at once.

The Warden shows its focus before it acts ("Warden's focus: Flame — brace for
damage"), so you can read its plan and answer it: shield against Flame, heal
against Thorn, press the attack while it mends. First life to 0 loses.

Mouse or keyboard: keys 1–7 play a card, Space ends your turn.

## Layout

- `game/index.html` — the table, title and end screens.
- `game/style.css` — all of the table's look: felt, cards, animations.
- `game/src/cards.js` — the four suits, costs and the 24-card deck.
- `game/src/state.js` — the duel's rules: turns, ember, combos, poison, endings.
- `game/src/ai.js` — the Warden's brain and the intent it telegraphs.
- `game/src/render.js` — drawing the table, hands, played cards and floats.
- `game/src/shots.js` — screenshot presets (`?shot=title|table|win|loss`).
- `game/src/main.js` — boot, input and the Warden's turn loop.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun library.

## Screenshots

1. `1-title.jpg` — the title screen and rules.
2. `2-table.jpg` — a mid-duel table: both hands, life totals, ember, intent.
3. `3-win.jpg` — the victory screen with duel stats.
4. `4-loss.jpg` — the defeat screen with duel stats.

## License

MIT — see [LICENSE](LICENSE).
