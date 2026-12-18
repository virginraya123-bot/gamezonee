/* ==========================================================================
   Game 6: Rock Paper Scissors (Player vs Neon CPU)
   ========================================================================== */

(function () {
  'use strict';

  const CHOICES = {
    rock: { label: 'Rock', emoji: '✊', beats: 'scissors' },
    paper: { label: 'Paper', emoji: '✋', beats: 'rock' },
    scissors: { label: 'Scissors', emoji: '✌️', beats: 'paper' },
  };
  const CHOICE_KEYS = Object.keys(CHOICES);

  GameZone.registerGame('rock-paper-scissors', (ctx) => {
    const saved = ctx.storage.getGameData('rock-paper-scissors', {
      player: 0,
      cpu: 0,
      ties: 0,
      streak: 0,
    });

    let stats = {
      player: saved.player || 0,
      cpu: saved.cpu || 0,
      ties: saved.ties || 0,
      streak: saved.streak || 0,
    };
    let isAnimating = false;
    let roundTimer = null;

    ctx.stage.innerHTML = `
      <div class="rps-wrapper">
        <div class="rps-scoreboard">
          <div class="rps-score-card">
            <span>You</span>
            <strong id="rpsPlayerScore">0</strong>
          </div>
          <div class="rps-score-card">
            <span>Ties</span>
            <strong id="rpsTieScore">0</strong>
          </div>
          <div class="rps-score-card">
            <span>Neon CPU</span>
            <strong id="rpsCpuScore">0</strong>
          </div>
        </div>

        <div class="game-status-bar">
          <span>Current Streak: <strong id="rpsStreak">0</strong></span>
        </div>

        <div class="rps-arena">
          <div class="rps-fighter">
            <span class="rps-fighter-label">YOU</span>
            <div id="rpsPlayerHand" class="rps-hand-display">❔</div>
          </div>
          <span class="rps-vs">VS</span>
          <div class="rps-fighter">
            <span class="rps-fighter-label">CPU</span>
            <div id="rpsCpuHand" class="rps-hand-display">❔</div>
          </div>
        </div>

        <div id="rpsResultBanner" class="rps-result-banner">Choose your weapon to begin!</div>

        <div class="rps-choices" aria-label="Rock Paper Scissors Choices">
          <button type="button" class="rps-choice-btn" data-choice="rock">
            <span class="emoji">✊</span>
            <span class="label">Rock</span>
          </button>
          <button type="button" class="rps-choice-btn" data-choice="paper">
            <span class="emoji">✋</span>
            <span class="label">Paper</span>
          </button>
          <button type="button" class="rps-choice-btn" data-choice="scissors">
            <span class="emoji">✌️</span>
            <span class="label">Scissors</span>
          </button>
        </div>

        <button type="button" id="rpsResetBtn" class="btn btn-sm btn-danger-outline">Reset Scoreboard</button>
      </div>
    `;

    const playerScoreEl = ctx.stage.querySelector('#rpsPlayerScore');
    const tieScoreEl = ctx.stage.querySelector('#rpsTieScore');
    const cpuScoreEl = ctx.stage.querySelector('#rpsCpuScore');
    const streakEl = ctx.stage.querySelector('#rpsStreak');
    const playerHandEl = ctx.stage.querySelector('#rpsPlayerHand');
    const cpuHandEl = ctx.stage.querySelector('#rpsCpuHand');
    const bannerEl = ctx.stage.querySelector('#rpsResultBanner');
    const resetBtn = ctx.stage.querySelector('#rpsResetBtn');

    function syncUI() {
      playerScoreEl.textContent = String(stats.player);
      tieScoreEl.textContent = String(stats.ties);
      cpuScoreEl.textContent = String(stats.cpu);
      streakEl.textContent = String(stats.streak);
      ctx.storage.setGameData('rock-paper-scissors', stats);
      ctx.setScore(stats.streak);
    }

    function playRound(playerChoiceKey) {
      if (isAnimating || !CHOICES[playerChoiceKey]) return;
      isAnimating = true;
      ctx.sound.play('click');

      playerHandEl.textContent = '✊';
      cpuHandEl.textContent = '✊';
      playerHandEl.classList.add('shake');
      cpuHandEl.classList.add('shake');
      bannerEl.className = 'rps-result-banner';
      bannerEl.textContent = 'Rock... Paper... Scissors...';

      roundTimer = setTimeout(() => {
        playerHandEl.classList.remove('shake');
        cpuHandEl.classList.remove('shake');

        const cpuChoiceKey = CHOICE_KEYS[Math.floor(Math.random() * CHOICE_KEYS.length)];
        const pChoice = CHOICES[playerChoiceKey];
        const cChoice = CHOICES[cpuChoiceKey];

        playerHandEl.textContent = pChoice.emoji;
        cpuHandEl.textContent = cChoice.emoji;

        if (playerChoiceKey === cpuChoiceKey) {
          stats.ties += 1;
          bannerEl.className = 'rps-result-banner draw';
          bannerEl.textContent = `Draw! Both chose ${pChoice.label}.`;
          ctx.sound.play('flip');
        } else if (pChoice.beats === cpuChoiceKey) {
          stats.player += 1;
          stats.streak += 1;
          bannerEl.className = 'rps-result-banner win';
          bannerEl.textContent = `You Win! ${pChoice.label} beats ${cChoice.label}.`;
          ctx.sound.play('win');
        } else {
          stats.cpu += 1;
          stats.streak = 0;
          bannerEl.className = 'rps-result-banner lose';
          bannerEl.textContent = `CPU Wins! ${cChoice.label} beats ${pChoice.label}.`;
          ctx.sound.play('gameover');
        }

        syncUI();
        isAnimating = false;
      }, 420);
    }

    function resetMatch() {
      if (roundTimer) clearTimeout(roundTimer);
      isAnimating = false;
      stats = { player: 0, cpu: 0, ties: 0, streak: 0 };
      playerHandEl.textContent = '❔';
      cpuHandEl.textContent = '❔';
      bannerEl.className = 'rps-result-banner';
      bannerEl.textContent = 'Choose your weapon to begin!';
      ctx.hideResult();
      syncUI();
    }

    ctx.stage.querySelectorAll('.rps-choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => playRound(btn.dataset.choice));
    });

    resetBtn.addEventListener('click', () => {
      ctx.sound.play('click');
      resetMatch();
      ctx.toast('Rock Paper Scissors scoreboard reset.');
    });

    syncUI();

    return {
      restart: resetMatch,
      destroy() {
        if (roundTimer) clearTimeout(roundTimer);
      },
    };
  });
})();
