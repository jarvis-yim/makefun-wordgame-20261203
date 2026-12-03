// Word Cascade — configuration.
// All tuning for the grid, the clock, the scoring and the waves lives here
// so the rest of the game can stay dumb about numbers.

const CONFIG = {
  // The board is a square of letter tiles.
  cols: 6,
  rows: 6,
  // Words must be at least this long to count.
  minWord: 3,
  // Seconds on the clock when a wave starts.
  waveSeconds: 75,
  // Lives at the start of a run.
  startLives: 3,
  maxLives: 3,
  // Points for a word of a given length. Longer words pay much better so
  // hunting for the long one is worth more than spamming short ones.
  pointsByLength: { 3: 30, 4: 55, 5: 90, 6: 140, 7: 200, 8: 300 },
  // Score a wave asks for before it lets the player through.
  targetForWave: (wave) => 120 + (wave - 1) * 140,
  // Bonus for clearing a wave, scaled by the wave just finished.
  clearBonus: (wave) => 100 + wave * 50,
  // How many fresh letters drop in at once when tiles are cleared.
  // (The board refills column by column from the top.)
  // Canvas layout (logical pixels; the page scales the canvas to fit).
  canvasWidth: 960,
  canvasHeight: 720,
  boardX: 280,
  boardY: 150,
  tile: 60,
  gap: 8,
  // Colours.
  colors: {
    bg: '#101827',
    bgTop: '#16233a',
    panel: '#1c2b45',
    panelEdge: '#2c4066',
    tile: '#f4ead5',
    tileEdge: '#c9b489',
    tileText: '#22304a',
    tileSelected: '#ffc53d',
    tileSelectedEdge: '#e09c00',
    tileHint: '#8fd3ff',
    accent: '#ffc53d',
    good: '#7ee081',
    bad: '#ff6b6b',
    text: '#f2f5fa',
    muted: '#9fb0cc',
    wordTray: '#0d1526',
  },
};

// Frequency-weighted letter bag, roughly English letter frequency with the
// rare letters thinned out so boards stay playable. Q, Z, X and J appear
// rarely but are worth hunting because the words that use them pay the same
// length points — a small thrill, not a trap.
const LETTER_BAG =
  'EEEEEEEEEEEE' +
  'AAAAAAAAA' +
  'IIIIIIIII' +
  'OOOOOOOO' +
  'NNNNNN' +
  'RRRRRR' +
  'TTTTTT' +
  'LLLL' +
  'SSSS' +
  'UUUU' +
  'DDDD' +
  'GGGG' +
  'BBBB' +
  'CCCC' +
  'MMMM' +
  'PPPP' +
  'FFFF' +
  'HHHH' +
  'WWWW' +
  'YYYY' +
  'KK' +
  'VV' +
  'XX' +
  'ZZ' +
  'JJ' +
  'QQ';
