// Word Cascade — canvas rendering.
// Everything on screen is drawn from the state object: the HUD at the top
// (score, lives, wave, target, timer), the letter board, the word tray and
// the buttons, plus the menu / wave-clear / game-over overlays.

function tileXY(r, c) {
  return {
    x: CONFIG.boardX + c * (CONFIG.tile + CONFIG.gap),
    y: CONFIG.boardY + r * (CONFIG.tile + CONFIG.gap),
  };
}

function fallOffset(state, r, c) {
  for (const f of state.falls) {
    if (f.r === r && f.c === c) {
      const eased = 1 - Math.pow(1 - Math.min(f.t, 1), 3);
      const span = (CONFIG.tile + CONFIG.gap) * (r - f.fromRow);
      return (1 - eased) * span;
    }
  }
  return 0;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.beginPath();
  ctx.moveTo(10, 18);
  ctx.bezierCurveTo(0, 10, -2, 2, 4, 2);
  ctx.bezierCurveTo(8, 2, 10, 5, 10, 7);
  ctx.bezierCurveTo(10, 5, 12, 2, 16, 2);
  ctx.bezierCurveTo(22, 2, 20, 10, 10, 18);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5d73' : '#3a4a68';
  ctx.fill();
  ctx.restore();
}

function drawBoard(ctx, state) {
  const shake = state.shakeAt && Date.now() - state.shakeAt < 300
    ? Math.sin((Date.now() - state.shakeAt) / 30) * 5
    : 0;
  ctx.save();
  ctx.translate(shake, 0);
  // Selection path between picked tiles.
  if (state.selected.length > 1) {
    ctx.strokeStyle = CONFIG.colors.accent;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    state.selected.forEach((s, i) => {
      const p = tileXY(s.r, s.c);
      const cx = p.x + CONFIG.tile / 2;
      const cy = p.y + CONFIG.tile / 2 + fallOffset(state, s.r, s.c);
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
  }
  for (let r = 0; r < CONFIG.rows; r++) {
    for (let c = 0; c < CONFIG.cols; c++) {
      const p = tileXY(r, c);
      const y = p.y + fallOffset(state, r, c);
      const picked = isSelected(state, r, c);
      const order = state.selected.findIndex((s) => s.r === r && s.c === c);
      ctx.fillStyle = picked ? CONFIG.colors.tileSelected : CONFIG.colors.tile;
      roundRect(ctx, p.x, y, CONFIG.tile, CONFIG.tile, 14);
      ctx.fill();
      ctx.strokeStyle = picked ? CONFIG.colors.tileSelectedEdge : CONFIG.colors.tileEdge;
      ctx.lineWidth = picked ? 4 : 2;
      ctx.stroke();
      ctx.fillStyle = CONFIG.colors.tileText;
      ctx.font = 'bold 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.grid[r][c], p.x + CONFIG.tile / 2, y + CONFIG.tile / 2 + 2);
      if (picked) {
        ctx.fillStyle = '#7a5b00';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(String(order + 1), p.x + 8, y + 17);
      }
    }
  }
  ctx.restore();
}

// Buttons live under the board; their rectangles are recomputed here and
// shared with input.js through window.WORDGAME_BUTTONS.
function drawButtons(ctx, state) {
  const defs = [
    { id: 'submit', label: 'SUBMIT', x: 60, w: 250 },
    { id: 'clear', label: 'CLEAR', x: 330, w: 200 },
    { id: 'shuffle', label: 'SHUFFLE', x: 550, w: 200 },
    { id: 'hint', label: 'HINT', x: 770, w: 130 },
  ];
  const y = CONFIG.boardY + CONFIG.rows * (CONFIG.tile + CONFIG.gap) + 14;
  const h = 48;
  window.WORDGAME_BUTTONS = [];
  for (const d of defs) {
    const enabled = state.screen === 'playing' &&
      (d.id === 'submit' ? state.word.length >= CONFIG.minWord : true);
    ctx.fillStyle = enabled ? CONFIG.colors.panel : '#182642';
    roundRect(ctx, d.x, y, d.w, h, 12);
    ctx.fill();
    ctx.strokeStyle = enabled ? CONFIG.colors.panelEdge : '#24344f';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = enabled ? CONFIG.colors.text : CONFIG.colors.muted;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(d.label, d.x + d.w / 2, y + h / 2 + 1);
    window.WORDGAME_BUTTONS.push({ id: d.id, x: d.x, y, w: d.w, h, enabled });
  }
}

function drawHud(ctx, state) {
  const W = CONFIG.canvasWidth;
  // Title + wave on the top row.
  ctx.textBaseline = 'middle';
  ctx.fillStyle = CONFIG.colors.text;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WORD CASCADE', 60, 46);
  ctx.textAlign = 'right';
  ctx.fillStyle = CONFIG.colors.accent;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('WAVE ' + state.wave, W - 60, 46);
  // Lives (hearts) under the title.
  for (let i = 0; i < CONFIG.maxLives; i++) {
    drawHeart(ctx, 76 + i * 36, 96, 26, i < state.lives);
  }
  ctx.fillStyle = CONFIG.colors.muted;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 60, 128);
  // Score, big and centred.
  ctx.textAlign = 'center';
  ctx.fillStyle = CONFIG.colors.muted;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('SCORE', W / 2, 92);
  ctx.fillStyle = CONFIG.colors.text;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(String(state.score), W / 2, 122);
  // Target progress, right side.
  ctx.textAlign = 'right';
  ctx.fillStyle = CONFIG.colors.muted;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('TARGET ' + state.target, W - 60, 92);
  const prog = Math.min(state.waveScore / state.target, 1);
  ctx.fillStyle = '#24344f';
  roundRect(ctx, W - 260, 106, 200, 14, 7);
  ctx.fill();
  ctx.fillStyle = prog >= 1 ? CONFIG.colors.good : CONFIG.colors.accent;
  roundRect(ctx, W - 260, 106, 200 * prog, 14, 7);
  ctx.fill();
  ctx.fillStyle = CONFIG.colors.text;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.waveScore + ' / ' + state.target, W - 260, 136);
  // Timer bar across the top of the board, board width, seconds at the
  // right end of the HUD row above it.
  const tFrac = Math.max(state.timeLeft / CONFIG.waveSeconds, 0);
  const barW = CONFIG.cols * (CONFIG.tile + CONFIG.gap) - CONFIG.gap;
  ctx.fillStyle = '#24344f';
  roundRect(ctx, CONFIG.boardX, 152 - 8, barW, 10, 5);
  ctx.fill();
  ctx.fillStyle = state.timeLeft <= 10 ? CONFIG.colors.bad : CONFIG.colors.good;
  roundRect(ctx, CONFIG.boardX, 152 - 8, barW * tFrac, 10, 5);
  ctx.fill();
  ctx.fillStyle = state.timeLeft <= 10 ? CONFIG.colors.bad : CONFIG.colors.muted;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(Math.ceil(state.timeLeft) + 's', W - 60, 136);
  // Word tray + message under the buttons.
  const trayY = CONFIG.boardY + CONFIG.rows * (CONFIG.tile + CONFIG.gap) + 74;
  ctx.fillStyle = CONFIG.colors.wordTray;
  roundRect(ctx, 60, trayY - 8, W - 120, 42, 10);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillStyle = state.word ? CONFIG.colors.accent : CONFIG.colors.muted;
  const spaced = state.word ? state.word.split('').join(' ') : 'tap letters to spell a word';
  ctx.fillText(spaced, W / 2, trayY + 14);
  if (state.message) {
    const age = Date.now() - state.messageAt;
    if (age < 2600) {
      ctx.globalAlpha = age > 2000 ? 1 - (age - 2000) / 600 : 1;
      ctx.fillStyle = state.messageKind === 'good'
        ? CONFIG.colors.good
        : state.messageKind === 'bad' ? CONFIG.colors.bad : CONFIG.colors.muted;
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText(state.message, W / 2, trayY + 52);
      ctx.globalAlpha = 1;
    }
  }
  // Combo badge.
  if (state.combo >= 2 && state.screen === 'playing') {
    ctx.fillStyle = CONFIG.colors.accent;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('COMBO x' + state.combo, 60, trayY + 52);
  }
}

function drawOverlay(ctx, state) {
  const W = CONFIG.canvasWidth;
  const H = CONFIG.canvasHeight;
  ctx.fillStyle = 'rgba(8, 13, 26, 0.82)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  if (state.screen === 'menu') {
    ctx.fillStyle = CONFIG.colors.accent;
    ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.fillText('WORD CASCADE', W / 2, 170);
    ctx.fillStyle = CONFIG.colors.text;
    ctx.font = '28px system-ui, sans-serif';
    ctx.fillText('Letters rain down. Spell words. Clear the board.', W / 2, 235);
    ctx.fillStyle = CONFIG.colors.muted;
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Click next-door letters (or type them) to spell a word,', W / 2, 300);
    ctx.fillText('then SUBMIT. Valid words clear tiles and score points.', W / 2, 332);
    ctx.fillText('Reach the target before the clock runs out. 3 lives.', W / 2, 364);
    ctx.fillText('Longer words pay much more — and combos pay extra.', W / 2, 396);
    ctx.fillStyle = CONFIG.colors.good;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO PLAY', W / 2, 480);
    ctx.fillStyle = CONFIG.colors.muted;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('BEST ' + state.best + '    •    WAVE TARGET ' + CONFIG.targetForWave(1) + ' PTS', W / 2, 540);
  } else if (state.screen === 'waveclear') {
    ctx.fillStyle = CONFIG.colors.good;
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('WAVE ' + state.wave + ' CLEAR!', W / 2, 200);
    ctx.fillStyle = CONFIG.colors.text;
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText('SCORE ' + state.score, W / 2, 280);
    ctx.fillStyle = CONFIG.colors.muted;
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText(state.wordsFound + ' words  •  best combo x' + state.bestCombo +
      '  •  longest: ' + (state.longestWord || '—').toUpperCase(), W / 2, 340);
    ctx.fillStyle = CONFIG.colors.accent;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER FOR WAVE ' + (state.wave + 1), W / 2, 440);
  } else if (state.screen === 'gameover') {
    ctx.fillStyle = CONFIG.colors.bad;
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('GAME OVER', W / 2, 180);
    ctx.fillStyle = CONFIG.colors.text;
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText(state.message || '', W / 2, 240);
    ctx.fillStyle = CONFIG.colors.muted;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', W / 2, 300);
    ctx.fillStyle = CONFIG.colors.accent;
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText(String(state.score), W / 2, 380);
    ctx.fillStyle = CONFIG.colors.text;
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText('WAVE ' + state.wave + '  •  ' + state.wordsFound + ' WORDS  •  BEST COMBO x' +
      state.bestCombo + '  •  LONGEST ' + (state.longestWord || '—').toUpperCase(), W / 2, 450);
    ctx.fillStyle = state.score >= state.best && state.score > 0 ? CONFIG.colors.good : CONFIG.colors.muted;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(state.score >= state.best && state.score > 0 ? '★ NEW BEST! ★' : 'BEST ' + state.best, W / 2, 500);
    ctx.fillStyle = CONFIG.colors.good;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO PLAY AGAIN', W / 2, 580);
  }
}

function render(ctx, state) {
  const W = CONFIG.canvasWidth;
  const H = CONFIG.canvasHeight;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, CONFIG.colors.bgTop);
  grad.addColorStop(1, CONFIG.colors.bg);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  drawHud(ctx, state);
  drawBoard(ctx, state);
  drawButtons(ctx, state);
  if (state.screen !== 'playing') drawOverlay(ctx, state);
}
