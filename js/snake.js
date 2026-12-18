/* ==========================================================================
   Game 2: Snake Game (HTML5 Canvas + Keyboard & Touch Controls)
   ========================================================================== */

(function () {
  'use strict';

  GameZone.registerGame('snake', (ctx) => {
    const GRID_SIZE = 20;
    const CANVAS_PX = 420;
    const CELL = CANVAS_PX / GRID_SIZE;

    ctx.stage.innerHTML = `
      <div class="game-status-bar">
        <span>Level: <strong id="snakeLevel">1</strong></span>
        <span>Length: <strong id="snakeLength">3</strong></span>
        <span>Speed: <strong id="snakeSpeed">1.0x</strong></span>
      </div>
      <canvas id="snakeCanvas" class="game-canvas" width="${CANVAS_PX}" height="${CANVAS_PX}" aria-label="Snake Game Canvas"></canvas>
      <div class="touch-controls" aria-label="Snake Touch Controls">
        <div class="touch-dpad">
          <button type="button" class="touch-btn touch-up" data-dir="UP" aria-label="Move Up">&#9650;</button>
          <button type="button" class="touch-btn touch-left" data-dir="LEFT" aria-label="Move Left">&#9664;</button>
          <button type="button" class="touch-btn touch-down" data-dir="DOWN" aria-label="Move Down">&#9660;</button>
          <button type="button" class="touch-btn touch-right" data-dir="RIGHT" aria-label="Move Right">&#9654;</button>
        </div>
      </div>
    `;

    const canvas = ctx.stage.querySelector('#snakeCanvas');
    const c = canvas.getContext('2d');
    const levelEl = ctx.stage.querySelector('#snakeLevel');
    const lengthEl = ctx.stage.querySelector('#snakeLength');
    const speedEl = ctx.stage.querySelector('#snakeSpeed');

    let snake = [];
    let dir = { x: 1, y: 0 };
    let dirQueue = [];
    let food = { x: 14, y: 10 };
    let bonusFood = null;
    let bonusTicks = 0;
    let score = 0;
    let level = 1;
    let isPaused = false;
    let isGameOver = false;
    let tickMs = 135;
    let lastTick = 0;
    let rafId = null;
    let touchStart = null;
    let bestScoreBeaten = false;

    const DIR_MAP = {
      UP: { x: 0, y: -1 },
      DOWN: { x: 0, y: 1 },
      LEFT: { x: -1, y: 0 },
      RIGHT: { x: 1, y: 0 },
    };

    function spawnCell(occupied) {
      let cell;
      let attempts = 0;
      do {
        cell = {
          x: Math.floor(Math.random() * GRID_SIZE),
          y: Math.floor(Math.random() * GRID_SIZE),
        };
        attempts += 1;
      } while (
        attempts < 200 &&
        occupied.some((seg) => seg.x === cell.x && seg.y === cell.y)
      );
      return cell;
    }

    function updateStatusBar() {
      levelEl.textContent = String(level);
      lengthEl.textContent = String(snake.length);
      speedEl.textContent = `${(135 / tickMs).toFixed(1)}x`;
    }

    function queueDirection(dirKey) {
      if (isPaused || isGameOver) return;
      const next = DIR_MAP[dirKey];
      if (!next) return;
      const lastPlanned = dirQueue.length ? dirQueue[dirQueue.length - 1] : dir;
      // Prevent 180-degree self-reversal or redundant repeats
      if (lastPlanned.x + next.x === 0 && lastPlanned.y + next.y === 0) return;
      if (lastPlanned.x === next.x && lastPlanned.y === next.y) return;
      if (dirQueue.length < 3) {
        dirQueue.push(next);
      }
    }

    function resetState() {
      snake = [
        { x: 6, y: 10 },
        { x: 5, y: 10 },
        { x: 4, y: 10 },
      ];
      dir = { x: 1, y: 0 };
      dirQueue = [];
      score = 0;
      level = 1;
      tickMs = 135;
      isPaused = false;
      isGameOver = false;
      bestScoreBeaten = false;
      bonusFood = null;
      bonusTicks = 0;
      food = spawnCell(snake);
      ctx.setScore(0);
      ctx.setPauseLabel(false);
      ctx.hideResult();
      updateStatusBar();
      lastTick = performance.now();
    }

    function step() {
      if (dirQueue.length) {
        dir = dirQueue.shift();
      }

      const head = {
        x: snake[0].x + dir.x,
        y: snake[0].y + dir.y,
      };

      // Wall collision
      if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        endGame();
        return;
      }

      // Self collision (exclude tail tip if not growing)
      const willEat = head.x === food.x && head.y === food.y;
      const bodyToCheck = willEat ? snake : snake.slice(0, -1);
      if (bodyToCheck.some((seg) => seg.x === head.x && seg.y === head.y)) {
        endGame();
        return;
      }

      snake.unshift(head);

      if (willEat) {
        score += 10;
        ctx.sound.play('score');
        const res = ctx.setScore(score);
        if (res.isNewHigh) bestScoreBeaten = true;

        level = 1 + Math.floor(score / 50);
        tickMs = Math.max(68, 135 - (level - 1) * 9);
        food = spawnCell(bonusFood ? [...snake, bonusFood] : snake);

        if (!bonusFood && Math.random() < 0.25) {
          bonusFood = spawnCell([...snake, food]);
          bonusTicks = 45;
        }
      } else {
        snake.pop();
      }

      if (bonusFood) {
        if (head.x === bonusFood.x && head.y === bonusFood.y) {
          score += 30;
          ctx.sound.play('match');
          const res = ctx.setScore(score);
          if (res.isNewHigh) bestScoreBeaten = true;
          bonusFood = null;
          bonusTicks = 0;
        } else {
          bonusTicks -= 1;
          if (bonusTicks <= 0) bonusFood = null;
        }
      }

      updateStatusBar();
    }

    function endGame() {
      isGameOver = true;
      ctx.sound.play('gameover');
      const res = ctx.submitHighScore(score);
      ctx.showResult({
        badge: 'GAME OVER',
        variant: 'gameover',
        title: 'System Crash!',
        message: 'Your cyber-serpent collided in the neon grid.',
        score,
        isNewHigh: bestScoreBeaten || res.isNewHigh,
        stats: [
          { label: 'Level', value: level },
          { label: 'Best', value: res.bestScore },
        ],
      });
    }

    function draw(now) {
      // Background & Grid
      c.fillStyle = '#050817';
      c.fillRect(0, 0, CANVAS_PX, CANVAS_PX);

      c.strokeStyle = 'rgba(59, 130, 246, 0.1)';
      c.lineWidth = 1;
      for (let i = 1; i < GRID_SIZE; i++) {
        const pos = i * CELL;
        c.beginPath();
        c.moveTo(pos, 0);
        c.lineTo(pos, CANVAS_PX);
        c.stroke();
        c.beginPath();
        c.moveTo(0, pos);
        c.lineTo(CANVAS_PX, pos);
        c.stroke();
      }

      // Draw Energy Food
      const pulse = 1 + Math.sin(now * 0.008) * 0.12;
      const fx = food.x * CELL + CELL / 2;
      const fy = food.y * CELL + CELL / 2;
      c.save();
      c.fillStyle = 'rgba(236, 72, 153, 0.28)';
      c.beginPath();
      c.arc(fx, fy, (CELL * 0.45) * pulse, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ec4899';
      c.beginPath();
      c.arc(fx, fy, CELL * 0.3, 0, Math.PI * 2);
      c.fill();
      c.restore();

      // Draw Bonus Golden Orb
      if (bonusFood) {
        const bx = bonusFood.x * CELL + CELL / 2;
        const by = bonusFood.y * CELL + CELL / 2;
        c.save();
        c.fillStyle = 'rgba(245, 158, 11, 0.28)';
        c.beginPath();
        c.arc(bx, by, CELL * 0.48 * pulse, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#f59e0b';
        c.beginPath();
        c.arc(bx, by, CELL * 0.32, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }

      // Draw Snake Segments
      snake.forEach((seg, idx) => {
        const isHead = idx === 0;
        const ratio = 1 - idx / Math.max(1, snake.length);
        const pad = isHead ? 1.5 : 2.5;
        const x = seg.x * CELL + pad;
        const y = seg.y * CELL + pad;
        const size = CELL - pad * 2;

        c.fillStyle = isHead
          ? '#22d3ee'
          : `rgb(${Math.round(59 + ratio * 20)}, ${Math.round(130 + ratio * 80)}, 246)`;

        c.beginPath();
        c.roundRect(x, y, size, size, isHead ? 6 : 5);
        c.fill();

        if (isHead) {
          c.fillStyle = '#050817';
          const eyeOffsetX = dir.x !== 0 ? (dir.x > 0 ? 11 : 5) : 5;
          const eyeOffsetY = dir.y !== 0 ? (dir.y > 0 ? 11 : 5) : 5;
          c.beginPath();
          c.arc(seg.x * CELL + eyeOffsetX, seg.y * CELL + eyeOffsetY, 2.2, 0, Math.PI * 2);
          c.arc(
            seg.x * CELL + (dir.x !== 0 ? eyeOffsetX : CELL - 5),
            seg.y * CELL + (dir.y !== 0 ? eyeOffsetY : CELL - 5),
            2.2,
            0,
            Math.PI * 2
          );
          c.fill();
        }
      });

      if (isPaused && !isGameOver) {
        c.fillStyle = 'rgba(4, 6, 18, 0.72)';
        c.fillRect(0, 0, CANVAS_PX, CANVAS_PX);
        c.fillStyle = '#22d3ee';
        c.font = '700 24px Orbitron, sans-serif';
        c.textAlign = 'center';
        c.fillText('PAUSED', CANVAS_PX / 2, CANVAS_PX / 2);
      }
    }

    function loop(now) {
      if (!isPaused && !isGameOver && now - lastTick >= tickMs) {
        lastTick = now;
        step();
      }
      draw(now);
      rafId = requestAnimationFrame(loop);
    }

    function togglePause() {
      if (isGameOver) return;
      isPaused = !isPaused;
      ctx.setPauseLabel(isPaused);
      if (!isPaused) lastTick = performance.now();
    }

    function onKeyDown(e) {
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault();
      }
      if (key === 'arrowup' || key === 'w') queueDirection('UP');
      else if (key === 'arrowdown' || key === 's') queueDirection('DOWN');
      else if (key === 'arrowleft' || key === 'a') queueDirection('LEFT');
      else if (key === 'arrowright' || key === 'd') queueDirection('RIGHT');
      else if (key === 'p') togglePause();
    }

    // Touch D-Pad buttons
    ctx.stage.querySelectorAll('[data-dir]').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        queueDirection(btn.dataset.dir);
      });
    });

    // Swipe gestures on canvas
    function onTouchStart(e) {
      const t = e.touches[0];
      touchStart = { x: t.clientX, y: t.clientY };
    }

    function onTouchEnd(e) {
      if (!touchStart) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - touchStart.x;
      const dy = t.clientY - touchStart.y;
      touchStart = null;
      if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        queueDirection(dx > 0 ? 'RIGHT' : 'LEFT');
      } else {
        queueDirection(dy > 0 ? 'DOWN' : 'UP');
      }
    }

    window.addEventListener('keydown', onKeyDown);
    canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    canvas.addEventListener('touchend', onTouchEnd, { passive: true });

    resetState();
    rafId = requestAnimationFrame(loop);

    return {
      restart: resetState,
      togglePause,
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('keydown', onKeyDown);
        canvas.removeEventListener('touchstart', onTouchStart);
        canvas.removeEventListener('touchend', onTouchEnd);
      },
    };
  });
})();
