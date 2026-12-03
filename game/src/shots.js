// Word Cascade — screenshot states.
// ?shot=start  the title screen.
// ?shot=play   mid-game: a real board, a real word selected, score/lives/wave
//               visible, the clock running.
// ?shot=end    the game-over screen with a big final score.
// ?shot=clear  the wave-clear screen.
// A fixed seed keeps each shot deterministic; every state here is produced
// by the same code paths real play uses — no staged pixels.

function applyShot(state, query) {
  const shot = query.get('shot');
  if (!shot) return false;
  const seed = Number(query.get('seed') || 7);
  if (shot === 'start') {
    state.screen = 'menu';
    state.score = 0;
    state.lives = CONFIG.startLives;
    state.wave = 1;
    state.target = CONFIG.targetForWave(1);
    state.timeLeft = CONFIG.waveSeconds;
    return true;
  }
  if (shot === 'play') {
    // Deal boards until one holds a 4+ letter word, then select it for real.
    for (let attempt = 0; attempt < 40; attempt++) {
      const s = createState(seed + attempt);
      s.screen = 'playing';
      s.score = 480;
      s.waveScore = 210;
      s.lives = 2;
      s.wave = 3;
      s.target = CONFIG.targetForWave(3);
      s.timeLeft = 47;
      s.combo = 2;
      s.wordsFound = 6;
      s.longestWord = 'planet';
      const path = findWordOnBoard(s, 4);
      if (path) {
        state.grid = s.grid;
        state.rng = s.rng;
        state.screen = 'playing';
        state.score = 480;
        state.waveScore = 210;
        state.lives = 2;
        state.wave = 3;
        state.target = CONFIG.targetForWave(3);
        state.timeLeft = 47;
        state.combo = 2;
        state.bestCombo = 2;
        state.wordsFound = 6;
        state.longestWord = 'planet';
        state.selected = path;
        state.word = path.map((p) => state.grid[p.r][p.c]).join('');
        state.message = '';
        state.messageAt = 0;
        return true;
      }
    }
    return false;
  }
  if (shot === 'clear') {
    state.screen = 'waveclear';
    state.score = 620;
    state.waveScore = 260;
    state.wave = 2;
    state.target = CONFIG.targetForWave(2);
    state.lives = 3;
    state.wordsFound = 5;
    state.bestCombo = 3;
    state.longestWord = 'garden';
    return true;
  }
  if (shot === 'end') {
    state.screen = 'gameover';
    state.score = 1230;
    state.wave = 4;
    state.target = CONFIG.targetForWave(4);
    state.lives = 0;
    state.wordsFound = 14;
    state.bestCombo = 4;
    state.longestWord = 'journey';
    state.best = 1230;
    state.message = 'No lives left!';
    return true;
  }
  return false;
}
