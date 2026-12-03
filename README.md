# Word Cascade

A word game people want to play: letters rain onto a 6×6 board, you spell
words from next-door letters, valid words clear tiles and score — and fresh
letters cascade down to fill the gaps.

## How to play

- **Click** letters that touch (including diagonally) to spell a word, or
  just **type** the letters on your keyboard. `Enter` submits, `Backspace`
  takes a letter back, `Esc` clears the word.
- Words need **3+ letters** and must be real English words. Longer words
  pay much more, and back-to-back valid words build a **combo**.
- Each **wave** has a target score and a 75-second clock. Hit the target to
  clear the wave (bonus points + 1 life back) and move on. Run out of time
  or submit a non-word and you lose a life. **3 lives** — then game over.
- Stuck? **Shuffle** rearranges the board for free; **Hint** (−15 pts)
  shows you a word the board holds.

## Run it

Serve the static files and open the page — no build step, no network:

```sh
node serve.ts        # http://localhost:8080/
```

## Layout

- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` (see `vendor/makefun-game.ts`).
- `game/index.html` + `game/src/*.js` — the whole game, static files only.
- `screenshots/` — real renders of the game (title, mid-game, wave clear,
  game over), taken with Playwright from `?shot=` states.
- `serve.ts` — local static server for playtesting.

## Screenshots

1. Title screen · 2. Mid-game with a word selected · 3. Wave clear ·
4. Game over with the final score.
