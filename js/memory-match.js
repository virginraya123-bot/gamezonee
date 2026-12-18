/* ==========================================================================
   Game 5: Memory Match (Interactive Card-Flipping Puzzle)
   ========================================================================== */

(function () {
  'use strict';

  const SYMBOLS = ['⚡', '🚀', '💎', '🎮', '🔥', '🛸', '🎯', '🔮', '👾', '⭐'];

  GameZone.registerGame('memory-match', (ctx) => {
    let pairCount = 8; // 8 pairs (4x4) or 10 pairs (4x5)
    let cards = [];
    let flippedCards = [];
    let matchedCount = 0;
    let moves = 0;
    let elapsedSec = 0;
    let timerId = null;
    let flipBackTimer = null;
    let lockBoard = false;
    let timerStarted = false;

    ctx.stage.innerHTML = `
      <div class="memory-wrapper">
        <div class="game-status-bar">
          <span>Moves: <strong id="memMoves">0</strong></span>
          <span>Time: <strong id="memTime">00:00</strong></span>
          <span>Pairs: <strong id="memPairs">0 / 8</strong></span>
        </div>

        <div class="memory-controls-row">
          <button type="button" id="memModeClassic" class="btn btn-sm btn-primary">4x4 (8 Pairs)</button>
          <button type="button" id="memModePro" class="btn btn-sm btn-secondary">4x5 (10 Pairs)</button>
          <button type="button" id="memShuffleBtn" class="btn btn-sm btn-secondary">Shuffle</button>
        </div>

        <div id="memGrid" class="memory-grid" aria-label="Memory Match Cards"></div>
      </div>
    `;

    const gridEl = ctx.stage.querySelector('#memGrid');
    const movesEl = ctx.stage.querySelector('#memMoves');
    const timeEl = ctx.stage.querySelector('#memTime');
    const pairsEl = ctx.stage.querySelector('#memPairs');
    const classicBtn = ctx.stage.querySelector('#memModeClassic');
    const proBtn = ctx.stage.querySelector('#memModePro');
    const shuffleBtn = ctx.stage.querySelector('#memShuffleBtn');

    function formatTime(sec) {
      const m = String(Math.floor(sec / 60)).padStart(2, '0');
      const s = String(sec % 60).padStart(2, '0');
      return `${m}:${s}`;
    }

    function stopTimers() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      if (flipBackTimer) {
        clearTimeout(flipBackTimer);
        flipBackTimer = null;
      }
    }

    function startTimer() {
      if (timerStarted) return;
      timerStarted = true;
      timerId = setInterval(() => {
        elapsedSec += 1;
        timeEl.textContent = formatTime(elapsedSec);
      }, 1000);
    }

    function shuffleArray(arr) {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function updateHud() {
      movesEl.textContent = String(moves);
      timeEl.textContent = formatTime(elapsedSec);
      pairsEl.textContent = `${matchedCount} / ${pairCount}`;
    }

    function setupBoard() {
      stopTimers();
      flippedCards = [];
      matchedCount = 0;
      moves = 0;
      elapsedSec = 0;
      lockBoard = false;
      timerStarted = false;
      ctx.setScore(0);
      ctx.hideResult();
      updateHud();

      const chosen = SYMBOLS.slice(0, pairCount);
      cards = shuffleArray([...chosen, ...chosen]);

      gridEl.classList.toggle('pro-grid', pairCount === 10);
      gridEl.innerHTML = '';

      cards.forEach((symbol, index) => {
        const cardBtn = document.createElement('button');
        cardBtn.type = 'button';
        cardBtn.className = 'memory-card';
        cardBtn.dataset.index = String(index);
        cardBtn.dataset.symbol = symbol;
        cardBtn.setAttribute('aria-label', `Card ${index + 1}`);
        cardBtn.innerHTML = `
          <span class="memory-face memory-back">?</span>
          <span class="memory-face memory-front">${symbol}</span>
        `;
        cardBtn.addEventListener('click', () => handleFlip(cardBtn));
        gridEl.appendChild(cardBtn);
      });
    }

    function handleFlip(cardBtn) {
      if (
        lockBoard ||
        cardBtn.classList.contains('flipped') ||
        cardBtn.classList.contains('matched')
      ) {
        return;
      }

      startTimer();
      ctx.sound.play('flip');
      cardBtn.classList.add('flipped');
      flippedCards.push(cardBtn);

      if (flippedCards.length < 2) return;

      moves += 1;
      updateHud();

      const [first, second] = flippedCards;
      if (first.dataset.symbol === second.dataset.symbol) {
        first.classList.add('matched');
        second.classList.add('matched');
        flippedCards = [];
        matchedCount += 1;
        ctx.sound.play('match');
        updateHud();

        const liveScore = matchedCount * 50;
        ctx.setScore(liveScore);

        if (matchedCount === pairCount) {
          handleWin();
        }
      } else {
        lockBoard = true;
        flipBackTimer = setTimeout(() => {
          first.classList.remove('flipped');
          second.classList.remove('flipped');
          flippedCards = [];
          lockBoard = false;
        }, 680);
      }
    }

    function handleWin() {
      stopTimers();
      ctx.sound.play('win');

      const base = pairCount * 100;
      const movePenalty = Math.max(0, (moves - pairCount) * 15);
      const timePenalty = elapsedSec * 3;
      const finalScore = Math.max(100, base - movePenalty - timePenalty);

      const res = ctx.setScore(finalScore);
      ctx.showResult({
        badge: 'VICTORY',
        variant: 'victory',
        title: 'Memory Mastered!',
        message: `All ${pairCount} pairs matched in ${moves} moves.`,
        score: finalScore,
        isNewHigh: res.isNewHigh,
        stats: [
          { label: 'Moves', value: moves },
          { label: 'Time', value: formatTime(elapsedSec) },
        ],
      });
    }

    function setDifficulty(pairs) {
      if (pairCount === pairs) return;
      pairCount = pairs;
      ctx.sound.play('click');
      classicBtn.className = `btn btn-sm ${pairCount === 8 ? 'btn-primary' : 'btn-secondary'}`;
      proBtn.className = `btn btn-sm ${pairCount === 10 ? 'btn-primary' : 'btn-secondary'}`;
      setupBoard();
    }

    classicBtn.addEventListener('click', () => setDifficulty(8));
    proBtn.addEventListener('click', () => setDifficulty(10));
    shuffleBtn.addEventListener('click', () => {
      ctx.sound.play('click');
      setupBoard();
    });

    setupBoard();

    return {
      restart: setupBoard,
      destroy: stopTimers,
    };
  });
})();
