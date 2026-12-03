// Word Cascade — input: mouse clicks and keyboard.
// Clicks on the board pick tiles; clicks below the board hit the buttons.
// The keyboard types letters straight onto the board, Enter submits,
// Backspace undoes one letter, Escape clears the word.

function canvasPos(canvas, evt) {
  const rect = canvas.getBoundingClientRect();
  const x = (evt.clientX - rect.left) * (CONFIG.canvasWidth / rect.width);
  const y = (evt.clientY - rect.top) * (CONFIG.canvasHeight / rect.height);
  return { x, y };
}

function tileAt(x, y) {
  const col = Math.floor((x - CONFIG.boardX) / (CONFIG.tile + CONFIG.gap));
  const row = Math.floor((y - CONFIG.boardY) / (CONFIG.tile + CONFIG.gap));
  if (col < 0 || col >= CONFIG.cols || row < 0 || row >= CONFIG.rows) return null;
  const p = tileXY(row, col);
  if (x > p.x + CONFIG.tile || y > p.y + CONFIG.tile) return null;
  return { r: row, c: col };
}

function buttonAt(x, y) {
  for (const b of window.WORDGAME_BUTTONS || []) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

// Shuffle the board letters without changing the multiset: every letter
// stays, only positions change. Costs nothing; it is a lifeline when the
// board looks dead.
function shuffleBoard(state) {
  if (state.screen !== 'playing') return;
  const letters = [];
  for (let r = 0; r < CONFIG.rows; r++) {
    for (let c = 0; c < CONFIG.cols; c++) letters.push(state.grid[r][c]);
  }
  shuffle(state.rng, letters);
  let i = 0;
  for (let r = 0; r < CONFIG.rows; r++) {
    for (let c = 0; c < CONFIG.cols; c++) {
      state.grid[r][c] = letters[i++];
      state.falls.push(makeFall({ r, c }, r - 2));
    }
  }
  clearSelection(state);
  setMessage(state, 'Board shuffled.', 'info');
}

// Hint: highlight the first word the board holds, if there is one. It
// costs 15 points so it is a tool, not a crutch.
function hintWord(state) {
  if (state.screen !== 'playing') return;
  const path = findWordOnBoard(state, 4);
  if (!path) {
    setMessage(state, 'No word of 4+ letters on this board — shuffle!', 'info');
    return;
  }
  state.score = Math.max(0, state.score - 15);
  state.waveScore = Math.max(0, state.waveScore - 15);
  state.selected = path.slice();
  state.word = path.map((s) => state.grid[s.r][s.c]).join('');
  setMessage(state, 'Hint: ' + state.word.toUpperCase() + ' — press Enter to take it (−15).', 'info');
}

function bindInput(canvas, state, sfx) {
  canvas.addEventListener('pointerdown', (evt) => {
    const { x, y } = canvasPos(canvas, evt);
    if (state.screen === 'menu') {
      sfx.resume();
      startRun(state);
      return;
    }
    if (state.screen === 'waveclear') {
      nextWave(state);
      return;
    }
    if (state.screen === 'gameover') {
      startRun(state);
      return;
    }
    const btn = buttonAt(x, y);
    if (btn && btn.enabled) {
      if (btn.id === 'submit') { sfx.click(); submitWord(state); }
      if (btn.id === 'clear') { sfx.click(); clearSelection(state); }
      if (btn.id === 'shuffle') { sfx.click(); shuffleBoard(state); }
      if (btn.id === 'hint') { sfx.click(); hintWord(state); }
      return;
    }
    const tile = tileAt(x, y);
    if (tile) {
      sfx.tick();
      tapTile(state, tile.r, tile.c);
    }
  });

  window.addEventListener('keydown', (evt) => {
    if (state.screen === 'menu' || state.screen === 'waveclear' || state.screen === 'gameover') {
      if (evt.key === 'Enter' || evt.key === ' ') {
        evt.preventDefault();
        if (state.screen === 'menu' || state.screen === 'gameover') startRun(state);
        else nextWave(state);
      }
      return;
    }
    if (evt.key === 'Enter') {
      evt.preventDefault();
      submitWord(state);
    } else if (evt.key === 'Backspace') {
      evt.preventDefault();
      state.selected.pop();
      state.word = state.selected.map((s) => state.grid[s.r][s.c]).join('');
    } else if (evt.key === 'Escape') {
      clearSelection(state);
    } else if (/^[a-zA-Z]$/.test(evt.key)) {
      sfx.tick();
      typeLetter(state, evt.key);
    }
  });
}
