/* ==========================================================================
   Game 1: Tic Tac Toe (Two-Player Mode + Optional Bot Mode)
   ========================================================================== */

(function () {
  'use strict';

  const WIN_LINES = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];

  GameZone.registerGame('tictactoe', (ctx) => {
    const saved = ctx.storage.getGameData('tictactoe', { x: 0, o: 0, draws: 0 });
    let scores = { x: saved.x || 0, o: saved.o || 0, draws: saved.draws || 0 };
    let board = Array(9).fill('');
    let currentPlayer = 'X';
    let gameOver = false;
    let mode = 'pvp'; // 'pvp' (Two-Player default) | 'bot'
    let botTimer = null;

    ctx.stage.innerHTML = `
      <div class="ttt-wrapper">
        <div class="ttt-scoreboard">
          <div class="ttt-score-box x-box active-turn" id="tttBoxX">
            <span>Player X</span>
            <strong id="tttScoreX">0</strong>
          </div>
          <div class="ttt-score-box draw-box" id="tttBoxDraw">
            <span>Draws</span>
            <strong id="tttScoreDraw">0</strong>
          </div>
          <div class="ttt-score-box o-box" id="tttBoxO">
            <span id="tttLabelO">Player O</span>
            <strong id="tttScoreO">0</strong>
          </div>
        </div>

        <div class="game-status-bar" id="tttStatus">Player X's Turn</div>

        <div class="ttt-board" id="tttBoard" role="grid" aria-label="Tic Tac Toe Board"></div>

        <div class="ttt-toolbar">
          <button type="button" id="tttModePvp" class="btn btn-sm btn-primary">2 Players</button>
          <button type="button" id="tttModeBot" class="btn btn-sm btn-secondary">vs Bot</button>
          <button type="button" id="tttResetScores" class="btn btn-sm btn-danger-outline">Reset Scores</button>
        </div>
      </div>
    `;

    const boardEl = ctx.stage.querySelector('#tttBoard');
    const statusEl = ctx.stage.querySelector('#tttStatus');
    const scoreXEl = ctx.stage.querySelector('#tttScoreX');
    const scoreOEl = ctx.stage.querySelector('#tttScoreO');
    const scoreDrawEl = ctx.stage.querySelector('#tttScoreDraw');
    const boxXEl = ctx.stage.querySelector('#tttBoxX');
    const boxOEl = ctx.stage.querySelector('#tttBoxO');
    const labelOEl = ctx.stage.querySelector('#tttLabelO');
    const modePvpBtn = ctx.stage.querySelector('#tttModePvp');
    const modeBotBtn = ctx.stage.querySelector('#tttModeBot');
    const resetScoresBtn = ctx.stage.querySelector('#tttResetScores');

    function syncScores() {
      scoreXEl.textContent = scores.x;
      scoreOEl.textContent = scores.o;
      scoreDrawEl.textContent = scores.draws;
      ctx.storage.setGameData('tictactoe', scores);
      ctx.setScore(scores.x);
    }

    function updateTurnUI() {
      boxXEl.classList.toggle('active-turn', !gameOver && currentPlayer === 'X');
      boxOEl.classList.toggle('active-turn', !gameOver && currentPlayer === 'O');
      if (!gameOver) {
        const name = currentPlayer === 'O' && mode === 'bot' ? 'Neon Bot (O)' : `Player ${currentPlayer}`;
        statusEl.textContent = `${name}'s Turn`;
      }
    }

    function checkWinner() {
      for (const line of WIN_LINES) {
        const [a, b, c] = line;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
          return { winner: board[a], line };
        }
      }
      if (board.every((cell) => cell !== '')) {
        return { winner: 'DRAW', line: [] };
      }
      return null;
    }

    function renderBoard(winLine = []) {
      boardEl.innerHTML = '';
      board.forEach((value, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ttt-cell';
        if (value === 'X') btn.classList.add('x-mark');
        if (value === 'O') btn.classList.add('o-mark');
        if (winLine.includes(idx)) btn.classList.add('win-cell');
        btn.textContent = value;
        btn.disabled = Boolean(value) || gameOver || (mode === 'bot' && currentPlayer === 'O');
        btn.setAttribute('aria-label', `Cell ${idx + 1}${value ? ` marked ${value}` : ''}`);
        btn.addEventListener('click', () => handleMove(idx));
        boardEl.appendChild(btn);
      });
    }

    function pickBotMove() {
      // 1. Win if possible, 2. Block X if needed, 3. Take center, 4. Corner, 5. Random
      const emptyIndices = board
        .map((val, i) => (val === '' ? i : -1))
        .filter((i) => i !== -1);

      for (const symbol of ['O', 'X']) {
        for (const idx of emptyIndices) {
          board[idx] = symbol;
          const res = checkWinner();
          board[idx] = '';
          if (res && res.winner === symbol) return idx;
        }
      }

      if (board[4] === '') return 4;
      const corners = [0, 2, 6, 8].filter((i) => board[i] === '');
      if (corners.length) return corners[Math.floor(Math.random() * corners.length)];
      return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    }

    function handleMove(index) {
      if (gameOver || board[index] !== '') return;

      board[index] = currentPlayer;
      ctx.sound.play('click');

      const result = checkWinner();
      if (result) {
        gameOver = true;
        renderBoard(result.line);

        if (result.winner === 'DRAW') {
          scores.draws += 1;
          syncScores();
          statusEl.textContent = "It's a Draw!";
          ctx.sound.play('flip');
          ctx.showResult({
            badge: 'DRAW MATCH',
            variant: 'victory',
            title: 'Stalemate!',
            message: 'Neither player gave an inch. Ready for a rematch?',
            stats: [
              { label: 'X Wins', value: scores.x },
              { label: 'O Wins', value: scores.o },
            ],
          });
        } else {
          const winnerName = result.winner === 'O' && mode === 'bot' ? 'Neon Bot' : `Player ${result.winner}`;
          if (result.winner === 'X') scores.x += 1;
          else scores.o += 1;

          const scoreRes = ctx.submitHighScore(scores.x);
          syncScores();
          statusEl.textContent = `${winnerName} Wins!`;
          ctx.sound.play(result.winner === 'O' && mode === 'bot' ? 'gameover' : 'win');

          ctx.showResult({
            badge: result.winner === 'O' && mode === 'bot' ? 'CPU VICTORY' : 'VICTORY',
            variant: result.winner === 'O' && mode === 'bot' ? 'gameover' : 'victory',
            title: `${winnerName} Wins!`,
            message: 'Three in a row! Start another round to extend the rivalry.',
            isNewHigh: result.winner === 'X' && scoreRes.isNewHigh,
            stats: [
              { label: 'Player X', value: scores.x },
              { label: mode === 'bot' ? 'Neon Bot' : 'Player O', value: scores.o },
            ],
          });
        }
        updateTurnUI();
        return;
      }

      currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
      renderBoard();
      updateTurnUI();

      if (mode === 'bot' && currentPlayer === 'O' && !gameOver) {
        botTimer = setTimeout(() => {
          const move = pickBotMove();
          if (move !== undefined) handleMove(move);
        }, 320);
      }
    }

    function restart() {
      if (botTimer) clearTimeout(botTimer);
      board = Array(9).fill('');
      currentPlayer = 'X';
      gameOver = false;
      ctx.hideResult();
      renderBoard();
      updateTurnUI();
    }

    function setMode(newMode) {
      if (mode === newMode) return;
      mode = newMode;
      ctx.sound.play('click');
      modePvpBtn.className = `btn btn-sm ${mode === 'pvp' ? 'btn-primary' : 'btn-secondary'}`;
      modeBotBtn.className = `btn btn-sm ${mode === 'bot' ? 'btn-primary' : 'btn-secondary'}`;
      labelOEl.textContent = mode === 'bot' ? 'Neon Bot' : 'Player O';
      restart();
    }

    modePvpBtn.addEventListener('click', () => setMode('pvp'));
    modeBotBtn.addEventListener('click', () => setMode('bot'));
    resetScoresBtn.addEventListener('click', () => {
      ctx.sound.play('click');
      scores = { x: 0, o: 0, draws: 0 };
      syncScores();
      restart();
      ctx.toast('Tic Tac Toe scoreboard reset.');
    });

    syncScores();
    renderBoard();
    updateTurnUI();

    return {
      restart,
      destroy() {
        if (botTimer) clearTimeout(botTimer);
      },
    };
  });
})();
