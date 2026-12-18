/* ==========================================================================
   Game 4: Space Shooter (HTML5 Canvas Arcade Combat)
   ========================================================================== */

(function () {
  'use strict';

  GameZone.registerGame('space-shooter', (ctx) => {
    const W = 420;
    const H = 500;

    ctx.stage.innerHTML = `
      <div class="game-status-bar">
        <span>Lives: <strong id="spaceLives">&#10084;&#10084;&#10084;</strong></span>
        <span>Wave: <strong id="spaceWave">1</strong></span>
        <button type="button" id="spaceAutoFireBtn" class="btn btn-sm btn-secondary">Auto-Fire: OFF</button>
      </div>
      <canvas id="spaceCanvas" class="game-canvas" width="${W}" height="${H}" aria-label="Space Shooter Canvas"></canvas>
      <div class="touch-controls" aria-label="Space Shooter Touch Controls">
        <button type="button" class="touch-btn" id="spaceLeft">&#9664;</button>
        <button type="button" class="touch-btn" id="spaceUp">&#9650;</button>
        <button type="button" class="touch-btn" id="spaceDown">&#9660;</button>
        <button type="button" class="touch-btn" id="spaceRight">&#9654;</button>
        <button type="button" class="touch-btn fire-btn" id="spaceFire">FIRE</button>
      </div>
    `;

    const canvas = ctx.stage.querySelector('#spaceCanvas');
    const c = canvas.getContext('2d');
    const livesEl = ctx.stage.querySelector('#spaceLives');
    const waveEl = ctx.stage.querySelector('#spaceWave');
    const autoFireBtn = ctx.stage.querySelector('#spaceAutoFireBtn');

    const keys = { left: false, right: false, up: false, down: false, fire: false };
    const stars = Array.from({ length: 58 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.8 + 0.6,
      spd: Math.random() * 1.6 + 0.7,
    }));

    let player = null;
    let bullets = [];
    let enemyBullets = [];
    let enemies = [];
    let particles = [];
    let score = 0;
    let lives = 3;
    let wave = 1;
    let fireCooldown = 0;
    let spawnTimer = 30;
    let autoFire = false;
    let isPaused = false;
    let isGameOver = false;
    let rafId = null;
    let lastTime = 0;
    let bestScoreBeaten = false;

    function resetState() {
      player = {
        x: W / 2,
        y: H - 56,
        w: 36,
        h: 36,
        invuln: 0,
      };
      bullets = [];
      enemyBullets = [];
      enemies = [];
      particles = [];
      score = 0;
      lives = 3;
      wave = 1;
      fireCooldown = 0;
      spawnTimer = 24;
      isPaused = false;
      isGameOver = false;
      bestScoreBeaten = false;
      ctx.setScore(0);
      ctx.setPauseLabel(false);
      ctx.hideResult();
      updateHud();
    }

    function updateHud() {
      livesEl.innerHTML = lives > 0 ? '&#10084;'.repeat(lives) : '0';
      waveEl.textContent = String(wave);
    }

    function createExplosion(x, y, color, count = 12) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const speed = 1.2 + Math.random() * 3.4;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 24 + Math.random() * 12,
          color,
        });
      }
    }

    function spawnEnemy() {
      const roll = Math.random();
      let type = 'scout';
      if (wave >= 2 && roll > 0.72) type = 'cruiser';
      else if (roll > 0.45) type = 'interceptor';

      const cfg = {
        scout: { w: 30, h: 28, hp: 1, spd: 1.8 + wave * 0.16, color: '#f43f5e', pts: 10 },
        interceptor: { w: 32, h: 30, hp: 1, spd: 2.3 + wave * 0.18, color: '#a855f7', pts: 20 },
        cruiser: { w: 44, h: 38, hp: 3, spd: 1.2 + wave * 0.1, color: '#f59e0b', pts: 40 },
      }[type];

      enemies.push({
        type,
        x: 26 + Math.random() * (W - 52),
        y: -cfg.h,
        w: cfg.w,
        h: cfg.h,
        hp: cfg.hp,
        maxHp: cfg.hp,
        spd: cfg.spd,
        color: cfg.color,
        pts: cfg.pts,
        phase: Math.random() * Math.PI * 2,
        shootTimer: 70 + Math.random() * 80,
      });
    }

    function damagePlayer() {
      if (player.invuln > 0 || isGameOver) return;
      lives -= 1;
      player.invuln = 85;
      ctx.sound.play('explosion');
      createExplosion(player.x, player.y, '#22d3ee', 18);
      updateHud();

      if (lives <= 0) {
        isGameOver = true;
        ctx.sound.play('gameover');
        const res = ctx.submitHighScore(score);
        ctx.showResult({
          badge: 'MISSION FAILED',
          variant: 'gameover',
          title: 'Hull Destroyed!',
          message: 'Enemy forces overwhelmed your starfighter.',
          score,
          isNewHigh: bestScoreBeaten || res.isNewHigh,
          stats: [
            { label: 'Wave Reached', value: wave },
            { label: 'Best Score', value: res.bestScore },
          ],
        });
      }
    }

    function update(dt) {
      // Scroll Stars
      stars.forEach((s) => {
        s.y += s.spd * dt;
        if (s.y > H) {
          s.y = -4;
          s.x = Math.random() * W;
        }
      });

      // Player Movement
      const moveSpd = 5.2 * dt;
      if (keys.left) player.x -= moveSpd;
      if (keys.right) player.x += moveSpd;
      if (keys.up) player.y -= moveSpd;
      if (keys.down) player.y += moveSpd;
      player.x = Math.max(24, Math.min(W - 24, player.x));
      player.y = Math.max(60, Math.min(H - 28, player.y));
      if (player.invuln > 0) player.invuln -= dt;

      // Twin Laser Firing
      if (fireCooldown > 0) fireCooldown -= dt;
      if ((keys.fire || autoFire) && fireCooldown <= 0) {
        bullets.push({ x: player.x - 9, y: player.y - 16, vy: -9.5 });
        bullets.push({ x: player.x + 9, y: player.y - 16, vy: -9.5 });
        fireCooldown = 11;
        ctx.sound.play('shoot');
      }

      // Move Player Bullets
      for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].y += bullets[i].vy * dt;
        if (bullets[i].y < -15) bullets.splice(i, 1);
      }

      // Spawn Enemies
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnEnemy();
        spawnTimer = Math.max(18, 52 - wave * 4);
      }

      // Move Enemies & Check Collisions
      for (let i = enemies.length - 1; i >= 0; i--) {
        const en = enemies[i];
        en.y += en.spd * dt;
        if (en.type === 'interceptor') {
          en.phase += 0.06 * dt;
          en.x += Math.sin(en.phase) * 2.1 * dt;
          en.x = Math.max(22, Math.min(W - 22, en.x));
        }

        // Enemy firing at higher waves
        if (wave >= 2 && en.y > 20 && en.y < H * 0.65) {
          en.shootTimer -= dt;
          if (en.shootTimer <= 0) {
            enemyBullets.push({ x: en.x, y: en.y + en.h / 2, vy: 4.1 + wave * 0.2 });
            en.shootTimer = Math.max(55, 130 - wave * 10);
          }
        }

        // Check Laser Hits
        let destroyed = false;
        for (let b = bullets.length - 1; b >= 0; b--) {
          const bul = bullets[b];
          if (
            Math.abs(bul.x - en.x) < en.w * 0.55 &&
            Math.abs(bul.y - en.y) < en.h * 0.55
          ) {
            bullets.splice(b, 1);
            en.hp -= 1;
            createExplosion(bul.x, bul.y, '#22d3ee', 4);
            if (en.hp <= 0) {
              destroyed = true;
              score += en.pts;
              wave = 1 + Math.floor(score / 150);
              const res = ctx.setScore(score);
              if (res.isNewHigh) bestScoreBeaten = true;
              updateHud();
              ctx.sound.play('explosion');
              createExplosion(en.x, en.y, en.color, 14);
              enemies.splice(i, 1);
              break;
            }
          }
        }
        if (destroyed) continue;

        // Player-Enemy Collision
        if (
          Math.abs(player.x - en.x) < (player.w + en.w) * 0.42 &&
          Math.abs(player.y - en.y) < (player.h + en.h) * 0.42
        ) {
          enemies.splice(i, 1);
          createExplosion(en.x, en.y, en.color, 12);
          damagePlayer();
          continue;
        }

        if (en.y > H + 36) {
          enemies.splice(i, 1);
        }
      }

      // Enemy Bullets
      for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const eb = enemyBullets[i];
        eb.y += eb.vy * dt;
        if (Math.abs(eb.x - player.x) < 16 && Math.abs(eb.y - player.y) < 16) {
          enemyBullets.splice(i, 1);
          damagePlayer();
          continue;
        }
        if (eb.y > H + 14) enemyBullets.splice(i, 1);
      }

      // Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
    }

    function render() {
      c.fillStyle = '#040614';
      c.fillRect(0, 0, W, H);

      // Stars
      stars.forEach((s) => {
        c.fillStyle = `rgba(226, 232, 240, ${0.35 + s.spd * 0.25})`;
        c.beginPath();
        c.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        c.fill();
      });

      // Player Lasers
      c.fillStyle = '#22d3ee';
      bullets.forEach((b) => {
        c.fillRect(b.x - 2, b.y - 8, 4, 14);
      });

      // Enemy Plasma
      c.fillStyle = '#fb7185';
      enemyBullets.forEach((eb) => {
        c.beginPath();
        c.arc(eb.x, eb.y, 4, 0, Math.PI * 2);
        c.fill();
      });

      // Enemies
      enemies.forEach((en) => {
        c.save();
        c.translate(en.x, en.y);
        c.fillStyle = en.color;
        c.beginPath();
        c.moveTo(0, en.h / 2);
        c.lineTo(-en.w / 2, -en.h / 4);
        c.lineTo(-en.w / 4, -en.h / 2);
        c.lineTo(en.w / 4, -en.h / 2);
        c.lineTo(en.w / 2, -en.h / 4);
        c.closePath();
        c.fill();

        c.fillStyle = '#090d22';
        c.beginPath();
        c.arc(0, 0, 5, 0, Math.PI * 2);
        c.fill();

        if (en.maxHp > 1 && en.hp < en.maxHp) {
          c.fillStyle = '#1e293b';
          c.fillRect(-16, -en.h / 2 - 8, 32, 4);
          c.fillStyle = '#22d3ee';
          c.fillRect(-16, -en.h / 2 - 8, 32 * (en.hp / en.maxHp), 4);
        }
        c.restore();
      });

      // Player Starfighter
      if (!isGameOver && (player.invuln <= 0 || Math.floor(player.invuln / 5) % 2 === 0)) {
        c.save();
        c.translate(player.x, player.y);
        // Thruster
        c.fillStyle = '#a855f7';
        c.beginPath();
        c.moveTo(-6, 15);
        c.lineTo(0, 24 + Math.random() * 6);
        c.lineTo(6, 15);
        c.closePath();
        c.fill();

        // Ship Wings & Hull
        c.fillStyle = '#3b82f6';
        c.strokeStyle = '#22d3ee';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(0, -18);
        c.lineTo(18, 15);
        c.lineTo(6, 10);
        c.lineTo(0, 17);
        c.lineTo(-6, 10);
        c.lineTo(-18, 15);
        c.closePath();
        c.fill();
        c.stroke();

        // Cockpit
        c.fillStyle = '#22d3ee';
        c.beginPath();
        c.moveTo(0, -8);
        c.lineTo(5, 5);
        c.lineTo(-5, 5);
        c.closePath();
        c.fill();
        c.restore();
      }

      // Particles
      particles.forEach((p) => {
        c.fillStyle = p.color;
        c.globalAlpha = Math.max(0, p.life / 36);
        c.beginPath();
        c.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
        c.fill();
      });
      c.globalAlpha = 1;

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
      const dt = Math.min(2.2, (now - lastTime) / 16.67);
      lastTime = now;
      if (!isPaused && !isGameOver) update(dt);
      render();
      rafId = requestAnimationFrame(loop);
    }

    function togglePause() {
      if (isGameOver) return;
      isPaused = !isPaused;
      ctx.setPauseLabel(isPaused);
      lastTime = performance.now();
    }

    autoFireBtn.addEventListener('click', () => {
      autoFire = !autoFire;
      ctx.sound.play('click');
      autoFireBtn.textContent = `Auto-Fire: ${autoFire ? 'ON' : 'OFF'}`;
      autoFireBtn.className = `btn btn-sm ${autoFire ? 'btn-primary' : 'btn-secondary'}`;
    });

    function onKeyDown(e) {
      const k = e.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) {
        e.preventDefault();
      }
      if (k === 'arrowleft' || k === 'a') keys.left = true;
      if (k === 'arrowright' || k === 'd') keys.right = true;
      if (k === 'arrowup' || k === 'w') keys.up = true;
      if (k === 'arrowdown' || k === 's') keys.down = true;
      if (k === ' ') keys.fire = true;
      if (k === 'p') togglePause();
    }

    function onKeyUp(e) {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') keys.left = false;
      if (k === 'arrowright' || k === 'd') keys.right = false;
      if (k === 'arrowup' || k === 'w') keys.up = false;
      if (k === 'arrowdown' || k === 's') keys.down = false;
      if (k === ' ') keys.fire = false;
    }

    function bindHold(selector, prop) {
      const btn = ctx.stage.querySelector(selector);
      const start = (e) => { e.preventDefault(); keys[prop] = true; };
      const stop = () => { keys[prop] = false; };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointerleave', stop);
      btn.addEventListener('pointercancel', stop);
    }

    bindHold('#spaceLeft', 'left');
    bindHold('#spaceRight', 'right');
    bindHold('#spaceUp', 'up');
    bindHold('#spaceDown', 'down');
    bindHold('#spaceFire', 'fire');

    // Touch/Pointer drag directly on canvas
    let dragging = false;
    function moveToPointer(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = W / rect.width;
      const scaleY = H / rect.height;
      player.x = Math.max(24, Math.min(W - 24, (e.clientX - rect.left) * scaleX));
      player.y = Math.max(60, Math.min(H - 28, (e.clientY - rect.top) * scaleY));
    }

    function onPointerDown(e) {
      dragging = true;
      moveToPointer(e);
    }
    function onPointerMove(e) {
      if (dragging && !isPaused && !isGameOver) moveToPointer(e);
    }
    function onPointerUp() {
      dragging = false;
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    resetState();
    rafId = requestAnimationFrame(loop);

    return {
      restart: resetState,
      togglePause,
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
      },
    };
  });
})();
