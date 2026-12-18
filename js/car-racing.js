/* ==========================================================================
   Game 3: Car Racing (2D Top-Down HTML5 Canvas Highway Racer)
   ========================================================================== */

(function () {
  'use strict';

  GameZone.registerGame('car-racing', (ctx) => {
    const W = 380;
    const H = 500;
    const ROAD_X = 44;
    const ROAD_W = W - ROAD_X * 2;
    const LANES = 4;
    const LANE_W = ROAD_W / LANES;

    ctx.stage.innerHTML = `
      <div class="game-status-bar">
        <span>Distance: <strong id="raceDistance">0 m</strong></span>
        <span>Speed: <strong id="raceSpeed">120 km/h</strong></span>
      </div>
      <canvas id="raceCanvas" class="game-canvas" width="${W}" height="${H}" aria-label="Car Racing Canvas"></canvas>
      <div class="touch-controls" aria-label="Car Racing Touch Controls">
        <button type="button" class="touch-btn" id="raceTouchLeft">&#9664; Left</button>
        <button type="button" class="touch-btn fire-btn" id="raceTouchBoost">NITRO</button>
        <button type="button" class="touch-btn" id="raceTouchRight">Right &#9654;</button>
      </div>
    `;

    const canvas = ctx.stage.querySelector('#raceCanvas');
    const c = canvas.getContext('2d');
    const distEl = ctx.stage.querySelector('#raceDistance');
    const speedEl = ctx.stage.querySelector('#raceSpeed');

    const keys = { left: false, right: false, boost: false, brake: false };

    let player = null;
    let traffic = [];
    let roadOffset = 0;
    let baseSpeed = 4.3;
    let distance = 0;
    let score = 0;
    let spawnCooldown = 0;
    let isPaused = false;
    let isGameOver = false;
    let rafId = null;
    let lastTime = 0;
    let bestScoreBeaten = false;

    const ENEMY_TYPES = [
      { color: '#f43f5e', w: 40, h: 72, speedMod: 0.72 },
      { color: '#f59e0b', w: 42, h: 76, speedMod: 0.85 },
      { color: '#a855f7', w: 44, h: 88, speedMod: 0.62 },
    ];

    function resetState() {
      player = {
        x: W / 2 - 20,
        y: H - 102,
        w: 40,
        h: 72,
      };
      traffic = [];
      roadOffset = 0;
      baseSpeed = 4.4;
      distance = 0;
      score = 0;
      spawnCooldown = 25;
      isPaused = false;
      isGameOver = false;
      bestScoreBeaten = false;
      ctx.setScore(0);
      ctx.setPauseLabel(false);
      ctx.hideResult();
      updateHud();
    }

    function updateHud() {
      const currentSpeed = getEffectiveSpeed();
      distEl.textContent = `${Math.floor(distance)} m`;
      speedEl.textContent = `${Math.round(currentSpeed * 28)} km/h`;
    }

    function getEffectiveSpeed() {
      let spd = baseSpeed;
      if (keys.boost) spd *= 1.42;
      if (keys.brake) spd *= 0.65;
      return spd;
    }

    function spawnTrafficWave() {
      // Pick 1 or 2 lanes so at least 2 lanes remain passable
      const laneIndices = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
      const count = Math.random() < 0.42 && baseSpeed > 5.2 ? 2 : 1;

      for (let i = 0; i < count; i++) {
        const lane = laneIndices[i];
        const tpl = ENEMY_TYPES[Math.floor(Math.random() * ENEMY_TYPES.length)];
        const x = ROAD_X + lane * LANE_W + (LANE_W - tpl.w) / 2;
        // Avoid overlapping an existing car near the top
        const tooClose = traffic.some((car) => Math.abs(car.x - x) < LANE_W * 0.7 && car.y < 140);
        if (!tooClose) {
          traffic.push({
            x,
            y: -tpl.h - i * 24,
            w: tpl.w,
            h: tpl.h,
            color: tpl.color,
            speedMod: tpl.speedMod,
          });
        }
      }
    }

    function drawCar(car, isPlayer) {
      c.save();
      c.translate(car.x, car.y);

      // Shadow
      c.fillStyle = 'rgba(0, 0, 0, 0.42)';
      c.beginPath();
      c.roundRect(3, 5, car.w, car.h, 10);
      c.fill();

      // Nitro flame on player
      if (isPlayer && !isGameOver) {
        const flameLen = keys.boost ? 20 + Math.random() * 10 : 9 + Math.random() * 5;
        c.fillStyle = keys.boost ? '#22d3ee' : '#3b82f6';
        c.beginPath();
        c.moveTo(car.w * 0.3, car.h);
        c.lineTo(car.w * 0.5, car.h + flameLen);
        c.lineTo(car.w * 0.7, car.h);
        c.closePath();
        c.fill();
      }

      // Car Body
      c.fillStyle = isPlayer ? '#22d3ee' : car.color;
      c.beginPath();
      c.roundRect(0, 0, car.w, car.h, 10);
      c.fill();

      // Windshield & Roof
      c.fillStyle = '#090e22';
      c.beginPath();
      c.roundRect(6, isPlayer ? 15 : 38, car.w - 12, 18, 4);
      c.fill();
      c.beginPath();
      c.roundRect(7, isPlayer ? 43 : 12, car.w - 14, 14, 3);
      c.fill();

      // Headlights / Taillights
      c.fillStyle = isPlayer ? '#e0f2fe' : '#fecdd3';
      const lightY = isPlayer ? -2 : car.h - 3;
      c.fillRect(5, lightY, 8, 4);
      c.fillRect(car.w - 13, lightY, 8, 4);

      c.restore();
    }

    function checkCollision(a, b) {
      const margin = 5;
      return (
        a.x + margin < b.x + b.w - margin &&
        a.x + a.w - margin > b.x + margin &&
        a.y + margin < b.y + b.h - margin &&
        a.y + a.h - margin > b.y + margin
      );
    }

    function update(dtFactor) {
      const speed = getEffectiveSpeed();
      roadOffset = (roadOffset + speed * 2.2 * dtFactor) % 44;

      // Steering
      const steerSpeed = 5.4 * dtFactor;
      if (keys.left) player.x -= steerSpeed;
      if (keys.right) player.x += steerSpeed;
      player.x = Math.max(ROAD_X + 4, Math.min(ROAD_X + ROAD_W - player.w - 4, player.x));

      // Progression & Score
      distance += speed * 0.45 * dtFactor;
      baseSpeed = Math.min(10.5, 4.4 + distance * 0.0022);
      const newScore = Math.floor(distance * 1.5);
      if (newScore > score) {
        score = newScore;
        const res = ctx.setScore(score);
        if (res.isNewHigh) bestScoreBeaten = true;
      }

      // Spawn & Move Traffic
      spawnCooldown -= speed * 0.25 * dtFactor;
      if (spawnCooldown <= 0) {
        spawnTrafficWave();
        spawnCooldown = Math.max(22, 46 - baseSpeed * 2.1);
      }

      for (let i = traffic.length - 1; i >= 0; i--) {
        const car = traffic[i];
        car.y += (speed * car.speedMod + 1.4) * dtFactor;

        if (checkCollision(player, car)) {
          endGame();
          return;
        }

        if (car.y > H + 30) {
          traffic.splice(i, 1);
          score += 5;
          const res = ctx.setScore(score);
          if (res.isNewHigh) bestScoreBeaten = true;
        }
      }

      updateHud();
    }

    function endGame() {
      isGameOver = true;
      ctx.sound.play('explosion');
      const res = ctx.submitHighScore(score);
      ctx.showResult({
        badge: 'CRASHED',
        variant: 'gameover',
        title: 'Collision Detected!',
        message: 'You clipped oncoming traffic on the neon expressway.',
        score,
        isNewHigh: bestScoreBeaten || res.isNewHigh,
        stats: [
          { label: 'Distance', value: `${Math.floor(distance)} m` },
          { label: 'Best Score', value: res.bestScore },
        ],
      });
    }

    function render() {
      // Roadside Night Terrain
      c.fillStyle = '#060918';
      c.fillRect(0, 0, W, H);

      // Asphalt Highway
      c.fillStyle = '#111830';
      c.fillRect(ROAD_X, 0, ROAD_W, H);

      // Neon Guardrails
      c.fillStyle = '#a855f7';
      c.fillRect(ROAD_X - 4, 0, 4, H);
      c.fillStyle = '#22d3ee';
      c.fillRect(ROAD_X + ROAD_W, 0, 4, H);

      // Scrolling Lane Markings
      c.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      c.lineWidth = 3;
      c.setLineDash([24, 20]);
      c.lineDashOffset = -roadOffset;
      for (let i = 1; i < LANES; i++) {
        const lx = ROAD_X + i * LANE_W;
        c.beginPath();
        c.moveTo(lx, 0);
        c.lineTo(lx, H);
        c.stroke();
      }
      c.setLineDash([]);

      traffic.forEach((car) => drawCar(car, false));
      drawCar(player, true);

      if (isPaused && !isGameOver) {
        c.fillStyle = 'rgba(4, 6, 18, 0.72)';
        c.fillRect(0, 0, W, H);
        c.fillStyle = '#22d3ee';
        c.font = '700 24px Orbitron, sans-serif';
        c.textAlign = 'center';
        c.fillText('PAUSED', W / 2, H / 2);
      }
    }

    function loop(now) {
      if (!lastTime) lastTime = now;
      const dtFactor = Math.min(2.2, (now - lastTime) / 16.67);
      lastTime = now;

      if (!isPaused && !isGameOver) {
        update(dtFactor);
      }
      render();
      rafId = requestAnimationFrame(loop);
    }

    function togglePause() {
      if (isGameOver) return;
      isPaused = !isPaused;
      ctx.setPauseLabel(isPaused);
      lastTime = performance.now();
    }

    function onKeyDown(e) {
      const k = e.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) {
        e.preventDefault();
      }
      if (k === 'arrowleft' || k === 'a') keys.left = true;
      if (k === 'arrowright' || k === 'd') keys.right = true;
      if (k === 'arrowup' || k === 'w') keys.boost = true;
      if (k === 'arrowdown' || k === 's') keys.brake = true;
      if (k === 'p') togglePause();
    }

    function onKeyUp(e) {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') keys.left = false;
      if (k === 'arrowright' || k === 'd') keys.right = false;
      if (k === 'arrowup' || k === 'w') keys.boost = false;
      if (k === 'arrowdown' || k === 's') keys.brake = false;
    }

    function bindHoldButton(selector, prop) {
      const btn = ctx.stage.querySelector(selector);
      const start = (e) => { e.preventDefault(); keys[prop] = true; };
      const stop = () => { keys[prop] = false; };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointerleave', stop);
      btn.addEventListener('pointercancel', stop);
    }

    bindHoldButton('#raceTouchLeft', 'left');
    bindHoldButton('#raceTouchRight', 'right');
    bindHoldButton('#raceTouchBoost', 'boost');

    function onCanvasPointerDown(e) {
      const rect = canvas.getBoundingClientRect();
      const relX = e.clientX - rect.left;
      if (relX < rect.width / 2) keys.left = true;
      else keys.right = true;
    }

    function onCanvasPointerUp() {
      keys.left = false;
      keys.right = false;
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointerdown', onCanvasPointerDown);
    window.addEventListener('pointerup', onCanvasPointerUp);

    resetState();
    rafId = requestAnimationFrame(loop);

    return {
      restart: resetState,
      togglePause,
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        canvas.removeEventListener('pointerdown', onCanvasPointerDown);
        window.removeEventListener('pointerup', onCanvasPointerUp);
      },
    };
  });
})();
