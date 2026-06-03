const UI = (() => {
  const G = window.Game;
  let canvas, ctx;
  let cellSize, gap, boardOffset;
  let particles = [];
  let animFrameId = null;
  let hoveredCell = null;

  const COLORS = {
    bg: '#0a0e1a',
    cellLit: '#f5a623',
    cellLitGlow: 'rgba(245,166,35,0.35)',
    cellDark: '#1c2233',
    cellDarkBorder: '#2a3350',
    cellHover: 'rgba(245,166,35,0.15)',
    gridLine: '#151b2e',
  };

  function init() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    resizeCanvas();
    bindEvents();
    G.generatePuzzle();
    updateInfoBar();
    startRenderLoop();
  }

  function resizeCanvas() {
    const container = document.getElementById('canvasContainer');
    const size = Math.min(container.clientWidth, 520);
    canvas.width = size;
    canvas.height = size;
    gap = Math.max(4, size * 0.012);
    cellSize = (size - gap * (G.GRID_SIZE + 1)) / G.GRID_SIZE;
    boardOffset = gap;
  }

  function bindEvents() {
    canvas.addEventListener('click', onCanvasClick);
    canvas.addEventListener('mousemove', onCanvasMouseMove);
    canvas.addEventListener('mouseleave', () => {
      hoveredCell = null;
    });
    canvas.addEventListener('touchstart', onCanvasTouch, { passive: false });

    document.getElementById('restartBtn').addEventListener('click', () => {
      G.resetGame();
      hideWinModal();
      particles = [];
      updateInfoBar();
    });

    document.getElementById('restartBtn2').addEventListener('click', () => {
      G.resetGame();
      hideWinModal();
      particles = [];
      updateInfoBar();
    });

    window.addEventListener('resize', () => {
      resizeCanvas();
    });
  }

  function getCellFromPos(x, y) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const cx = (x - rect.left) * scaleX;
    const cy = (y - rect.top) * scaleY;

    for (let r = 0; r < G.GRID_SIZE; r++) {
      for (let c = 0; c < G.GRID_SIZE; c++) {
        const cellX = boardOffset + c * (cellSize + gap);
        const cellY = boardOffset + r * (cellSize + gap);
        if (cx >= cellX && cx <= cellX + cellSize && cy >= cellY && cy <= cellY + cellSize) {
          return { row: r, col: c };
        }
      }
    }
    return null;
  }

  function onCanvasClick(e) {
    const cell = getCellFromPos(e.clientX, e.clientY);
    if (!cell) return;
    processClick(cell.row, cell.col);
  }

  function onCanvasTouch(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const cell = getCellFromPos(touch.clientX, touch.clientY);
    if (!cell) return;
    processClick(cell.row, cell.col);
  }

  function onCanvasMouseMove(e) {
    const cell = getCellFromPos(e.clientX, e.clientY);
    hoveredCell = cell;
  }

  function processClick(row, col) {
    const result = G.handleClick(row, col);
    if (!result) return;
    updateInfoBar();
    if (result.won) {
      spawnParticles();
      showWinModal(result.steps, result.time, result.isNewRecord, result.bestSteps);
    }
  }

  function updateInfoBar() {
    document.getElementById('stepCount').textContent = G.getSteps();
    document.getElementById('timerDisplay').textContent = G.formatTime(G.getElapsedTime());
    const best = G.getBestSteps();
    document.getElementById('bestCount').textContent = best !== null ? best : '--';
  }

  window.updateTimerDisplay = function (seconds) {
    document.getElementById('timerDisplay').textContent = G.formatTime(seconds);
  };

  function startRenderLoop() {
    function loop() {
      draw();
      animFrameId = requestAnimationFrame(loop);
    }
    loop();
  }

  function draw() {
    const now = performance.now();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const anims = G.getFlipAnimations();

    for (let r = 0; r < G.GRID_SIZE; r++) {
      for (let c = 0; c < G.GRID_SIZE; c++) {
        const x = boardOffset + c * (cellSize + gap);
        const y = boardOffset + r * (cellSize + gap);
        const lit = G.getCellState(r, c);
        const isHovered = hoveredCell && hoveredCell.row === r && hoveredCell.col === c;

        let animProgress = 1;
        const anim = anims.find(a => a.row === r && a.col === c);
        if (anim) {
          const elapsed = now - anim.startTime;
          animProgress = Math.min(1, elapsed / anim.duration);
        }

        drawCell(x, y, cellSize, lit, isHovered, animProgress);
      }
    }

    drawParticles(now);
  }

  function drawCell(x, y, size, lit, hovered, animProgress) {
    const radius = size * 0.18;

    ctx.save();

    if (lit) {
      const glowSize = size * 0.3 * easeOutCubic(animProgress);
      ctx.shadowColor = COLORS.cellLitGlow;
      ctx.shadowBlur = glowSize;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
    }

    const scale = 0.85 + 0.15 * easeOutBack(animProgress);
    const cx = x + size / 2;
    const cy = y + size / 2;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);

    ctx.beginPath();
    roundRect(ctx, x, y, size, size, radius);

    if (lit) {
      const grad = ctx.createRadialGradient(
        x + size * 0.4, y + size * 0.35, size * 0.05,
        x + size * 0.5, y + size * 0.5, size * 0.7
      );
      grad.addColorStop(0, '#ffe082');
      grad.addColorStop(0.5, COLORS.cellLit);
      grad.addColorStop(1, '#d4891a');
      ctx.fillStyle = grad;
    } else {
      const grad = ctx.createLinearGradient(x, y, x + size, y + size);
      grad.addColorStop(0, '#1a2035');
      grad.addColorStop(1, COLORS.cellDark);
      ctx.fillStyle = grad;
    }
    ctx.fill();

    if (!lit) {
      ctx.strokeStyle = COLORS.cellDarkBorder;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    if (hovered && !G.getIsWon()) {
      ctx.beginPath();
      roundRect(ctx, x, y, size, size, radius);
      ctx.fillStyle = COLORS.cellHover;
      ctx.fill();
    }

    if (lit) {
      ctx.beginPath();
      const iconSize = size * 0.2;
      const iconX = x + size / 2;
      const iconY = y + size / 2;
      ctx.arc(iconX, iconY, iconSize, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fill();
    }

    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function spawnParticles() {
    for (let i = 0; i < 60; i++) {
      particles.push({
        x: canvas.width / 2,
        y: canvas.height / 2,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 8 - 2,
        life: 1,
        decay: 0.008 + Math.random() * 0.012,
        size: 3 + Math.random() * 5,
        color: ['#f5a623', '#ffe082', '#ff7043', '#ffd54f', '#ffab40'][Math.floor(Math.random() * 5)],
      });
    }
  }

  function drawParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1;
      p.life -= p.decay;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function showWinModal(steps, time, isNewRecord, bestSteps) {
    const modal = document.getElementById('winModal');
    document.getElementById('winSteps').textContent = steps;
    document.getElementById('winTime').textContent = G.formatTime(time);
    const recordEl = document.getElementById('winRecord');
    if (isNewRecord) {
      recordEl.textContent = '🎉 新纪录！';
      recordEl.classList.add('new-record');
    } else {
      recordEl.textContent = `最佳记录: ${bestSteps} 步`;
      recordEl.classList.remove('new-record');
    }
    modal.classList.add('show');
  }

  function hideWinModal() {
    document.getElementById('winModal').classList.remove('show');
  }

  return { init };
})();

window.addEventListener('DOMContentLoaded', () => {
  UI.init();
});
