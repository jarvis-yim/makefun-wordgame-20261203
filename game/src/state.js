// Word Cascade — game state.
// One plain object holds the whole run: the board, the current selection,
// the score, the lives, the wave and its clock. Nothing here touches the
// canvas; render.js reads this state and draws it.

function newGrid(rng) {
  const grid = [];
  for (let r = 0; r < CONFIG.rows; r++) {
    const row = [];
    for (let c = 0; c < CONFIG.cols; c++) row.push(drawLetter(rng));
    grid.push(row);
  }
  return grid;
}

// A tile that is still sliding into place. Rendered with a y offset that
// eases to zero; state treats the tile as already in its cell.
function makeFall(cell, fromRow) {
  return { r: cell.r, c: cell.c, fromRow, t: 0 };
}

function createState(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    screen: 'menu', // menu | playing | waveclear | gameover
    grid: newGrid(rng),
    selected: [], // [{r, c}] in the order tapped, adjacent each step
    word: '',
    score: 0,
    waveScore: 0, // score earned inside the current wave
    lives: CONFIG.startLives,
    wave: 1,
    target: CONFIG.targetForWave(1),
    timeLeft: CONFIG.waveSeconds,
    combo: 0, // consecutive valid words without a miss
    bestCombo: 0,
    wordsFound: 0,
    longestWord: '',
    message: '',
    messageKind: '', // good | bad | info
    messageAt: 0,
    falls: [], // tiles animating downward
    shakeAt: 0, // when the last bad word happened (screen shake)
    best: 0, // best score, loaded from localStorage when available
    startedAt: 0,
    clearedWords: [], // words found this wave, for the wave-clear screen
  };
  try {
    state.best = Number(localStorage.getItem('wordcascade.best') || 0) || 0;
  } catch (e) {
    state.best = 0;
  }
  return state;
}

function saveBest(state) {
  try {
    if (state.score > state.best) {
      state.best = state.score;
      localStorage.setItem('wordcascade.best', String(state.best));
    }
  } catch (e) {
    // Storage may be unavailable (private mode, sandbox); the run still counts.
  }
}

function startRun(state) {
  state.screen = 'playing';
  state.score = 0;
  state.waveScore = 0;
  state.lives = CONFIG.startLives;
  state.wave = 1;
  state.target = CONFIG.targetForWave(1);
  state.timeLeft = CONFIG.waveSeconds;
  state.combo = 0;
  state.bestCombo = 0;
  state.wordsFound = 0;
  state.longestWord = '';
  state.selected = [];
  state.word = '';
  state.clearedWords = [];
  state.grid = newGrid(state.rng);
  state.falls = [];
  state.startedAt = Date.now();
  setMessage(state, 'Find a word! Tap next-door letters.', 'info');
}

function setMessage(state, text, kind) {
  state.message = text;
  state.messageKind = kind || 'info';
  state.messageAt = Date.now();
}

// Two cells are neighbours when they touch, including diagonally.
function adjacent(a, b) {
  return Math.abs(a.r - b.r) <= 1 && Math.abs(a.c - b.c) <= 1 &&
    !(a.r === b.r && a.c === b.c);
}

function isSelected(state, r, c) {
  return state.selected.some((s) => s.r === r && s.c === c);
}

// Tap a tile: extend the word when it is next to the last picked tile,
// tap the last picked tile again to take it back, otherwise start over.
function tapTile(state, r, c) {
  if (state.screen !== 'playing') return;
  const last = state.selected[state.selected.length - 1];
  if (last && last.r === r && last.c === c) {
    state.selected.pop();
  } else if (isSelected(state, r, c)) {
    return; // already in the word, not at the end: ignore
  } else if (state.selected.length === 0 || adjacent(last, { r, c })) {
    state.selected.push({ r, c });
  } else {
    // A fresh start from this tile.
    state.selected = [{ r, c }];
  }
  state.word = state.selected.map((s) => state.grid[s.r][s.c]).join('');
}

// Type a letter on the keyboard: pick a free neighbour tile holding it.
function typeLetter(state, letter) {
  if (state.screen !== 'playing') return;
  const want = letter.toUpperCase();
  const last = state.selected[state.selected.length - 1];
  const candidates = [];
  for (let r = 0; r < CONFIG.rows; r++) {
    for (let c = 0; c < CONFIG.cols; c++) {
      if (state.grid[r][c] !== want) continue;
      if (isSelected(state, r, c)) continue;
      const cell = { r, c };
      if (state.selected.length === 0 || adjacent(last, cell)) candidates.push(cell);
    }
  }
  if (candidates.length > 0) {
    // Prefer the one nearest the last tile so typing feels spatial.
    candidates.sort((a, b) => {
      const da = last ? Math.abs(a.r - last.r) + Math.abs(a.c - last.c) : 0;
      const db = last ? Math.abs(b.r - last.r) + Math.abs(b.c - last.c) : 0;
      return da - db;
    });
    state.selected.push(candidates[0]);
    state.word = state.selected.map((s) => state.grid[s.r][s.c]).join('');
  }
}

function clearSelection(state) {
  state.selected = [];
  state.word = '';
}

function pointsFor(word, wave, combo) {
  const base = CONFIG.pointsByLength[Math.min(word.length, 8)] || 300;
  const waveBonus = 1 + (wave - 1) * 0.1;
  const comboBonus = 1 + Math.min(combo, 8) * 0.15;
  return Math.round(base * waveBonus * comboBonus);
}

function submitWord(state) {
  if (state.screen !== 'playing') return;
  if (state.word.length < CONFIG.minWord) {
    setMessage(state, 'Too short — words need ' + CONFIG.minWord + '+ letters.', 'bad');
    return;
  }
  if (!isWord(state.word)) {
    state.lives -= 1;
    state.combo = 0;
    state.shakeAt = Date.now();
    clearSelection(state);
    if (state.lives <= 0) return endRun(state, 'No lives left!');
    setMessage(state, 'Not a word! −1 life.', 'bad');
    return;
  }
  const word = state.word;
  const gained = pointsFor(word, state.wave, state.combo);
  state.combo += 1;
  if (state.combo > state.bestCombo) state.bestCombo = state.combo;
  state.score += gained;
  state.waveScore += gained;
  state.wordsFound += 1;
  if (word.length > state.longestWord.length) state.longestWord = word;
  state.clearedWords.push(word);
  removeSelectedTiles(state);
  clearSelection(state);
  const comboText = state.combo >= 2 ? '  Combo x' + state.combo + '!' : '';
  setMessage(state, word.toUpperCase() + '  +' + gained + comboText, 'good');
  if (state.waveScore >= state.target) waveClear(state);
}

function removeSelectedTiles(state) {
  const picked = new Set(state.selected.map((s) => s.r + ',' + s.c));
  for (let c = 0; c < CONFIG.cols; c++) {
    let write = CONFIG.rows - 1;
    for (let r = CONFIG.rows - 1; r >= 0; r--) {
      if (!picked.has(r + ',' + c)) {
        if (write !== r) {
          state.grid[write][c] = state.grid[r][c];
          state.falls.push(makeFall({ r: write, c }, r));
        }
        write--;
      }
    }
    for (let r = write; r >= 0; r--) {
      state.grid[r][c] = drawLetter(state.rng);
      state.falls.push(makeFall({ r, c }, r - CONFIG.rows));
    }
  }
}

function waveClear(state) {
  const bonus = CONFIG.clearBonus(state.wave);
  state.score += bonus;
  state.screen = 'waveclear';
  if (state.lives < CONFIG.maxLives) state.lives += 1;
  setMessage(state, 'Wave ' + state.wave + ' clear! Bonus +' + bonus, 'good');
}

function nextWave(state) {
  state.wave += 1;
  state.target = CONFIG.targetForWave(state.wave);
  state.waveScore = 0;
  state.timeLeft = CONFIG.waveSeconds;
  state.clearedWords = [];
  state.screen = 'playing';
  state.grid = newGrid(state.rng);
  state.falls = [];
  clearSelection(state);
  setMessage(state, 'Wave ' + state.wave + ' — target ' + state.target + '!', 'info');
}

function endRun(state, why) {
  state.screen = 'gameover';
  saveBest(state);
  setMessage(state, why || 'Game over', 'bad');
}

// One tick of the wave clock. dt is seconds since the last tick.
function tick(state, dt) {
  if (state.screen !== 'playing') return;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.lives -= 1;
    clearSelection(state);
    if (state.lives <= 0) {
      endRun(state, 'Time up — no lives left!');
    } else {
      state.waveScore = 0;
      state.timeLeft = CONFIG.waveSeconds;
      state.grid = newGrid(state.rng);
      state.falls = [];
      setMessage(state, 'Time up! −1 life. Wave restarts.', 'bad');
    }
  }
  // Ease falling tiles toward their cells.
  for (const f of state.falls) f.t += dt * 6;
  state.falls = state.falls.filter((f) => f.t < 1);
}

// Find a word the board actually holds, for the play screenshot: walk the
// board for any dictionary word of at least `minLen` letters.
function findWordOnBoard(state, minLen) {
  const dirs = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr !== 0 || dc !== 0) dirs.push([dr, dc]);
    }
  }
  const found = [];
  function walk(r, c, path, text) {
    if (text.length >= minLen && isWord(text)) found.push(path.slice());
    if (text.length >= 8 || found.length > 0) return;
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= CONFIG.rows || nc < 0 || nc >= CONFIG.cols) continue;
      if (path.some((p) => p.r === nr && p.c === nc)) continue;
      path.push({ r: nr, c: nc });
      walk(nr, nc, path, text + state.grid[nr][nc]);
      path.pop();
      if (found.length > 0) return;
    }
  }
  for (let r = 0; r < CONFIG.rows && found.length === 0; r++) {
    for (let c = 0; c < CONFIG.cols && found.length === 0; c++) {
      walk(r, c, [{ r, c }], state.grid[r][c]);
    }
  }
  return found.length > 0 ? found[0] : null;
}
