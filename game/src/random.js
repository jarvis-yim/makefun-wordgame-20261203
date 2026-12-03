// Word Cascade — deterministic randomness.
// A tiny mulberry32 generator so a seed always rebuilds the same board.
// Screenshots use fixed seeds; real play uses a time-based seed.

function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one letter from the weighted bag with the given rng.
function drawLetter(rng) {
  const i = Math.floor(rng() * LETTER_BAG.length);
  return LETTER_BAG[i];
}

// Shuffle a copy of an array in place with the given rng (Fisher-Yates).
function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

// A fresh random seed from the clock, for real play.
function timeSeed() {
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}
