// Word Cascade — boot and the game loop.
// The loop ticks the wave clock on wall time and redraws every frame; the
// fall animation is driven by the same tick.

// Tiny synthesized sounds: no audio files, no network. Everything is a
// short oscillator blip through one shared AudioContext, created lazily on
// the first user gesture so browsers allow it.
const sfx = (() => {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = AC ? new AC() : null;
      } catch (e) {
        ctx = null;
      }
    }
    return ctx;
  }
  function blip(freq, dur, type, vol) {
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol || 0.08, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch (e) {
      // Sound is garnish; a failure must never break the game.
    }
  }
  return {
    resume() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    tick() { blip(660, 0.06, 'triangle', 0.05); },
    click() { blip(440, 0.05, 'square', 0.04); },
    good() { blip(523, 0.09, 'sine', 0.09); blip(784, 0.12, 'sine', 0.09); },
    bad() { blip(180, 0.18, 'sawtooth', 0.06); },
  };
})();

// Announce a valid word with a chime: state.js cannot reach the audio, so
// main.js watches for the score going up.
function watchScore(state) {
  let last = state.score;
  let lastLives = state.lives;
  return () => {
    if (state.score > last) sfx.good();
    if (state.lives < lastLives) sfx.bad();
    last = state.score;
    lastLives = state.lives;
  };
}

function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const query = new URLSearchParams(location.search);
  const seed = Number(query.get('seed') || timeSeed());
  const state = createState(seed);
  const onChange = watchScore(state);
  // Debug hook for playtests: lets a test read the board and the score.
  window.__wordcascade = state;
  const shot = applyShot(state, query);
  if (!shot) {
    // Real play: the menu shows a fresh board behind the overlay.
    state.screen = 'menu';
  }
  bindInput(canvas, state, sfx);

  let lastT = performance.now();
  function frame(now) {
    const dt = Math.min((now - lastT) / 1000, 0.1);
    lastT = now;
    tick(state, dt);
    onChange();
    render(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

document.addEventListener('DOMContentLoaded', boot);
