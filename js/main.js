/* ==========================================================================
   GameZone - Core Platform Engine, Storage, SoundFX, Filtering & Arena Manager
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    HIGH_SCORES: 'gamezone_highscores_v1',
    GAME_DATA: 'gamezone_gamedata_v1',
    MUTED: 'gamezone_muted_v1',
  };

  /**
   * Catalog of all six integrated mini-games.
   */
  const GAMES_CATALOG = [
    {
      id: 'tictactoe',
      title: 'Tic Tac Toe',
      category: 'Strategy',
      description: 'Classic 3x3 neon duel. Outsmart your opponent in 2-player local mode or test yourself against the bot.',
      thumb: 'assets/images/thumb-tictactoe.svg',
      controlsTag: 'Click / Tap',
      pausable: false,
      scoreLabel: 'X Wins',
      instructions: {
        summary: 'Take turns placing X and O marks on a 3x3 grid. Align three of your symbols horizontally, vertically, or diagonally to win the round.',
        controls: [
          'Click or tap any empty cell to place your mark.',
          'Switch between 2 Players (Local) and vs Bot anytime.',
          'Use Restart Round for a fresh board while keeping scores.'
        ],
        tips: [
          'Controlling the center square gives you four winning lines.',
          'Scores for Player X, Draws, and Player O are saved automatically.'
        ]
      }
    },
    {
      id: 'snake',
      title: 'Snake Game',
      category: 'Arcade',
      description: 'Steer the glowing cyber-serpent, absorb neon energy orbs, and survive as your speed steadily ramps up.',
      thumb: 'assets/images/thumb-snake.svg',
      controlsTag: 'Arrows / Swipe',
      pausable: true,
      scoreLabel: 'Points',
      instructions: {
        summary: 'Guide the neon snake around the arena to collect energy food. Each orb grows your tail and accelerates the pace.',
        controls: [
          'Desktop: Arrow Keys or W A S D to change direction.',
          'Desktop: Press P to Pause or Resume.',
          'Mobile: Use the on-screen D-Pad or swipe on the board.'
        ],
        tips: [
          'Regular energy orbs award +10 points.',
          'Rare golden bonus orbs award +30 points before vanishing.',
          'Avoid crashing into the arena walls or your own tail!'
        ]
      }
    },
    {
      id: 'car-racing',
      title: 'Car Racing',
      category: 'Racing',
      description: 'Dodge oncoming highway traffic at breakneck neon speeds while racking up distance and turbo points.',
      thumb: 'assets/images/thumb-car-racing.svg',
      controlsTag: 'Arrows / Touch',
      pausable: true,
      scoreLabel: 'Score',
      instructions: {
        summary: 'Weave through multi-lane night traffic in your cyber-racer. Speed increases over distance—stay sharp to avoid collisions.',
        controls: [
          'Desktop: Left / Right Arrows (or A / D) to steer.',
          'Desktop: Up / Down Arrows (or W / S) for Nitro Boost / Brake.',
          'Mobile: Hold Left / Right touch buttons or tap screen sides.'
        ],
        tips: [
          'Using Nitro Boost covers distance faster and earns bonus points.',
          'Press P to pause mid-race anytime.'
        ]
      }
    },
    {
      id: 'space-shooter',
      title: 'Space Shooter',
      category: 'Action',
      description: 'Pilot a twin-laser starfighter against relentless waves of enemy cruisers in deep neon space.',
      thumb: 'assets/images/thumb-space-shooter.svg',
      controlsTag: 'Arrows + Space',
      pausable: true,
      scoreLabel: 'Score',
      instructions: {
        summary: 'Defend the sector by blasting incoming alien ships before they collide with your hull or breach your defenses.',
        controls: [
          'Desktop: Arrow Keys or W A S D to pilot your ship.',
          'Desktop: Spacebar to fire lasers (or toggle Auto-Fire).',
          'Mobile: Use the touch D-Pad and FIRE button (or drag on canvas).'
        ],
        tips: [
          'You start with 3 Hull Lives—losing all 3 ends the mission.',
          'Waves increase enemy speed and introduce armored cruisers.'
        ]
      }
    },
    {
      id: 'memory-match',
      title: 'Memory Match',
      category: 'Puzzle',
      description: 'Flip holographic cards, memorize symbol positions, and clear every pair in as few moves as possible.',
      thumb: 'assets/images/thumb-memory-match.svg',
      controlsTag: 'Click / Tap',
      pausable: false,
      scoreLabel: 'Score',
      instructions: {
        summary: 'Flip two cards at a time to uncover matching cyber symbols. Match all pairs to win with a high efficiency score.',
        controls: [
          'Click or tap any face-down card to reveal its symbol.',
          'Choose between 4x4 Classic (8 pairs) or 4x5 Pro (10 pairs).',
          'Use Shuffle & Restart to deal a brand-new layout.'
        ],
        tips: [
          'Fewer moves and faster completion yield higher scores.',
          'Your best score is saved automatically upon clearing the board.'
        ]
      }
    },
    {
      id: 'rock-paper-scissors',
      title: 'Rock Paper Scissors',
      category: 'Casual',
      description: 'Face off against the Neon CPU in a snappy animated showdown. Build win streaks to top your record.',
      thumb: 'assets/images/thumb-rps.svg',
      controlsTag: 'Click / Tap',
      pausable: false,
      scoreLabel: 'Best Streak',
      instructions: {
        summary: 'Pick Rock, Paper, or Scissors to battle the CPU. Rock crushes Scissors, Scissors cuts Paper, and Paper covers Rock.',
        controls: [
          'Click or tap Rock, Paper, or Scissors to start the round.',
          'Click Reset Match to zero out the current session scoreboard.'
        ],
        tips: [
          'Consecutive wins increase your Win Streak.',
          'Your all-time Best Streak is saved automatically in localStorage.'
        ]
      }
    }
  ];

  /* ========================================================================
     Storage Manager
     ======================================================================== */
  const Storage = {
    _readJSON(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    },

    _writeJSON(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Ignore storage quota or private-mode errors gracefully
      }
    },

    getAllHighScores() {
      return this._readJSON(STORAGE_KEYS.HIGH_SCORES, {});
    },

    getHighScore(gameId) {
      const scores = this.getAllHighScores();
      return Number(scores[gameId]) || 0;
    },

    submitScore(gameId, score) {
      const numericScore = Math.max(0, Math.floor(Number(score) || 0));
      const scores = this.getAllHighScores();
      const prevBest = Number(scores[gameId]) || 0;
      const isNewHigh = numericScore > prevBest;
      const bestScore = isNewHigh ? numericScore : prevBest;

      if (isNewHigh) {
        scores[gameId] = numericScore;
        this._writeJSON(STORAGE_KEYS.HIGH_SCORES, scores);
        UI.refreshScoreDisplays();
      }
      return { isNewHigh, bestScore };
    },

    getTotalScore() {
      const scores = this.getAllHighScores();
      return Object.values(scores).reduce((sum, val) => sum + (Number(val) || 0), 0);
    },

    getGameData(gameId, fallback = {}) {
      const allData = this._readJSON(STORAGE_KEYS.GAME_DATA, {});
      return allData[gameId] ? { ...fallback, ...allData[gameId] } : { ...fallback };
    },

    setGameData(gameId, data) {
      const allData = this._readJSON(STORAGE_KEYS.GAME_DATA, {});
      allData[gameId] = data;
      this._writeJSON(STORAGE_KEYS.GAME_DATA, allData);
    },

    resetAll() {
      try {
        localStorage.removeItem(STORAGE_KEYS.HIGH_SCORES);
        localStorage.removeItem(STORAGE_KEYS.GAME_DATA);
      } catch {
        // Ignore
      }
      UI.refreshScoreDisplays();
    },

    getMuted() {
      return localStorage.getItem(STORAGE_KEYS.MUTED) === 'true';
    },

    setMuted(muted) {
      try {
        localStorage.setItem(STORAGE_KEYS.MUTED, String(Boolean(muted)));
      } catch {
        // Ignore
      }
    }
  };

  /* ========================================================================
     Web Audio Arcade Sound Engine
     ======================================================================== */
  const SoundFX = {
    ctx: null,
    muted: Storage.getMuted(),

    _ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    _tone(freq, duration, type = 'sine', volume = 0.12, slideTo = null, delay = 0) {
      const ctx = this._ensureContext();
      if (!ctx) return;

      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
      }

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + duration + 0.02);
    },

    play(effect) {
      if (this.muted) return;
      switch (effect) {
        case 'click':
          this._tone(580, 0.06, 'triangle', 0.1, 420);
          break;
        case 'flip':
          this._tone(420, 0.08, 'sine', 0.1, 680);
          break;
        case 'match':
          this._tone(523, 0.08, 'triangle', 0.12);
          this._tone(784, 0.14, 'triangle', 0.13, null, 0.07);
          break;
        case 'score':
          this._tone(620, 0.07, 'sine', 0.11);
          this._tone(920, 0.11, 'sine', 0.12, null, 0.06);
          break;
        case 'shoot':
          this._tone(860, 0.07, 'square', 0.06, 280);
          break;
        case 'explosion':
          this._tone(180, 0.18, 'sawtooth', 0.13, 48);
          break;
        case 'win':
          this._tone(523, 0.09, 'triangle', 0.12, null, 0);
          this._tone(659, 0.09, 'triangle', 0.12, null, 0.09);
          this._tone(784, 0.12, 'triangle', 0.13, null, 0.18);
          this._tone(1046, 0.24, 'triangle', 0.14, null, 0.28);
          break;
        case 'gameover':
          this._tone(360, 0.12, 'sawtooth', 0.1, 280, 0);
          this._tone(270, 0.14, 'sawtooth', 0.1, 210, 0.12);
          this._tone(190, 0.26, 'sawtooth', 0.11, 95, 0.25);
          break;
        default:
          this._tone(500, 0.05, 'sine', 0.08);
      }
    },

    toggleMute() {
      this.muted = !this.muted;
      Storage.setMuted(this.muted);
      UI.syncSoundButtons();
      if (!this.muted) {
        this.play('click');
      }
      UI.toast(this.muted ? 'Sound effects muted' : 'Sound effects enabled');
    }
  };

  /* ========================================================================
     UI & Game Arena Controller
     ======================================================================== */
  const registry = {};
  let activeGameId = null;
  let activeGameInstance = null;
  let currentFilter = 'all';
  let currentQuery = '';
  let arenaLoadTimer = null;

  const dom = {};

  function cacheDom() {
    dom.preloader = document.getElementById('preloader');
    dom.mobileMenuBtn = document.getElementById('mobileMenuBtn');
    dom.mobileMenu = document.getElementById('mobileMenu');
    dom.navSearchBtn = document.getElementById('navSearchBtn');
    dom.quickPlayBtn = document.getElementById('quickPlayBtn');
    dom.totalArcadeScore = document.getElementById('totalArcadeScore');
    dom.searchInput = document.getElementById('gameSearchInput');
    dom.clearSearchBtn = document.getElementById('clearSearchBtn');
    dom.categoryFilters = document.getElementById('categoryFilters');
    dom.gamesGrid = document.getElementById('gamesGrid');
    dom.emptyGamesState = document.getElementById('emptyGamesState');
    dom.resetFiltersBtn = document.getElementById('resetFiltersBtn');
    dom.resetAllScoresBtn = document.getElementById('resetAllScoresBtn');
    dom.contactForm = document.getElementById('contactForm');
    dom.currentYear = document.getElementById('currentYear');
    dom.toastContainer = document.getElementById('toastContainer');

    // Arena Modal Elements
    dom.arenaModal = document.getElementById('gameArenaModal');
    dom.arenaTitle = document.getElementById('arenaTitle');
    dom.arenaCategory = document.getElementById('arenaCategory');
    dom.arenaScore = document.getElementById('arenaScore');
    dom.arenaBestScore = document.getElementById('arenaBestScore');
    dom.arenaPauseBtn = document.getElementById('arenaPauseBtn');
    dom.arenaRestartBtn = document.getElementById('arenaRestartBtn');
    dom.arenaHelpBtn = document.getElementById('arenaHelpBtn');
    dom.backToGamesBtn = document.getElementById('backToGamesBtn');
    dom.arenaLoader = document.getElementById('arenaLoader');
    dom.gameStage = document.getElementById('gameStage');
    dom.arenaInstructions = document.getElementById('arenaInstructions');
    dom.instructionsSummary = document.getElementById('instructionsSummary');
    dom.instructionsControls = document.getElementById('instructionsControls');
    dom.instructionsTips = document.getElementById('instructionsTips');

    // Result Overlay
    dom.resultOverlay = document.getElementById('gameResultOverlay');
    dom.resultBadge = document.getElementById('resultBadge');
    dom.resultTitle = document.getElementById('resultTitle');
    dom.resultMessage = document.getElementById('resultMessage');
    dom.newHighScoreBanner = document.getElementById('newHighScoreBanner');
    dom.resultStats = document.getElementById('resultStats');
    dom.resultPlayAgainBtn = document.getElementById('resultPlayAgainBtn');
    dom.resultBackBtn = document.getElementById('resultBackBtn');
  }

  const UI = {
    toast(message, isError = false) {
      const el = document.createElement('div');
      el.className = `toast${isError ? ' error' : ''}`;
      el.textContent = message;
      dom.toastContainer.appendChild(el);
      setTimeout(() => {
        el.remove();
      }, 3000);
    },

    syncSoundButtons() {
      const buttons = document.querySelectorAll('.sound-btn');
      buttons.forEach((btn) => {
        btn.classList.toggle('muted', SoundFX.muted);
        const onIcon = btn.querySelector('.icon-sound-on');
        const offIcon = btn.querySelector('.icon-sound-off');
        if (onIcon && offIcon) {
          onIcon.classList.toggle('hidden', SoundFX.muted);
          offIcon.classList.toggle('hidden', !SoundFX.muted);
        }
      });
    },

    refreshScoreDisplays() {
      if (dom.totalArcadeScore) {
        dom.totalArcadeScore.textContent = Storage.getTotalScore().toLocaleString();
      }
      GAMES_CATALOG.forEach((game) => {
        const badge = document.querySelector(`[data-card-best="${game.id}"]`);
        if (badge) {
          badge.textContent = `Best: ${Storage.getHighScore(game.id)}`;
        }
      });
      if (activeGameId && dom.arenaBestScore) {
        dom.arenaBestScore.textContent = Storage.getHighScore(activeGameId);
      }
    },

    renderGamesCatalog() {
      const query = currentQuery.trim().toLowerCase();
      const filtered = GAMES_CATALOG.filter((game) => {
        const matchesCategory = currentFilter === 'all' || game.category === currentFilter;
        const matchesQuery =
          !query ||
          game.title.toLowerCase().includes(query) ||
          game.description.toLowerCase().includes(query) ||
          game.category.toLowerCase().includes(query);
        return matchesCategory && matchesQuery;
      });

      dom.gamesGrid.innerHTML = '';

      if (filtered.length === 0) {
        dom.emptyGamesState.classList.remove('hidden');
        return;
      }

      dom.emptyGamesState.classList.add('hidden');

      const fragment = document.createDocumentFragment();
      filtered.forEach((game) => {
        const card = document.createElement('article');
        card.className = 'game-card';
        card.innerHTML = `
          <div class="game-thumb-wrap">
            <img src="${game.thumb}" alt="${game.title} thumbnail" class="game-thumb" loading="lazy" />
            <div class="game-card-badges">
              <span class="category-badge">${game.category}</span>
              <span class="highscore-badge" data-card-best="${game.id}">Best: ${Storage.getHighScore(game.id)}</span>
            </div>
          </div>
          <div class="game-card-body">
            <h3 class="game-card-title">${game.title}</h3>
            <p class="game-card-desc">${game.description}</p>
            <div class="game-card-footer">
              <span class="controls-tag">${game.controlsTag}</span>
              <button type="button" class="btn btn-sm btn-primary btn-glow play-game-btn" data-game-id="${game.id}">
                Play Now
              </button>
            </div>
          </div>
        `;
        fragment.appendChild(card);
      });

      dom.gamesGrid.appendChild(fragment);
    },

    populateInstructions(game) {
      dom.instructionsSummary.textContent = game.instructions.summary;
      dom.instructionsControls.innerHTML = game.instructions.controls
        .map((item) => `<li>${item}</li>`)
        .join('');
      dom.instructionsTips.innerHTML = game.instructions.tips
        .map((item) => `<li>${item}</li>`)
        .join('');
    },

    showResult({ badge = 'GAME OVER', variant = 'gameover', title = 'Match Complete', message = '', score = null, isNewHigh = false, stats = [] }) {
      dom.resultBadge.textContent = badge;
      dom.resultBadge.className = `result-badge ${variant}`;
      dom.resultTitle.textContent = title;
      dom.resultMessage.textContent = message;
      dom.newHighScoreBanner.classList.toggle('hidden', !isNewHigh);

      const statItems = [...stats];
      if (score !== null && !statItems.some((s) => s.label === 'Score')) {
        statItems.unshift({ label: 'Score', value: score });
      }
      dom.resultStats.innerHTML = statItems
        .map((s) => `<div class="result-stat-item"><span>${s.label}</span><strong>${s.value}</strong></div>`)
        .join('');

      dom.resultOverlay.classList.remove('hidden');
    },

    hideResult() {
      dom.resultOverlay.classList.add('hidden');
    }
  };

  /* ========================================================================
     Arena Game Launcher & Lifecycle
     ======================================================================== */
  function destroyActiveGame() {
    if (arenaLoadTimer) {
      clearTimeout(arenaLoadTimer);
      arenaLoadTimer = null;
    }
    if (activeGameInstance && typeof activeGameInstance.destroy === 'function') {
      try {
        activeGameInstance.destroy();
      } catch (err) {
        console.error('Error cleaning up game:', err);
      }
    }
    activeGameInstance = null;
    dom.gameStage.innerHTML = '';
    UI.hideResult();
  }

  function launchGame(gameId) {
    const game = GAMES_CATALOG.find((g) => g.id === gameId);
    const factory = registry[gameId];
    if (!game || !factory) {
      UI.toast('Unable to load selected game.', true);
      return;
    }

    SoundFX.play('click');
    destroyActiveGame();
    activeGameId = gameId;

    dom.arenaTitle.textContent = game.title;
    dom.arenaCategory.textContent = game.category;
    dom.arenaScore.textContent = '0';
    dom.arenaBestScore.textContent = Storage.getHighScore(gameId);
    dom.arenaPauseBtn.classList.toggle('hidden', !game.pausable);
    dom.arenaPauseBtn.textContent = 'Pause';
    UI.populateInstructions(game);

    dom.arenaModal.classList.add('open');
    dom.arenaModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');

    dom.arenaLoader.classList.remove('hidden');

    arenaLoadTimer = setTimeout(() => {
      dom.arenaLoader.classList.add('hidden');

      const context = {
        gameId,
        stage: dom.gameStage,
        sound: SoundFX,
        storage: Storage,
        toast: UI.toast,
        setScore(value) {
          const cleanVal = Math.max(0, Math.floor(Number(value) || 0));
          dom.arenaScore.textContent = cleanVal;
          const result = Storage.submitScore(gameId, cleanVal);
          dom.arenaBestScore.textContent = result.bestScore;
          return result;
        },
        submitHighScore(value) {
          const result = Storage.submitScore(gameId, value);
          dom.arenaBestScore.textContent = result.bestScore;
          return result;
        },
        getBestScore() {
          return Storage.getHighScore(gameId);
        },
        setPauseLabel(isPaused) {
          dom.arenaPauseBtn.textContent = isPaused ? 'Resume' : 'Pause';
        },
        showResult(options) {
          UI.showResult(options);
        },
        hideResult() {
          UI.hideResult();
        }
      };

      activeGameInstance = factory(context);
    }, 200);
  }

  function closeArena() {
    if (!dom.arenaModal.classList.contains('open')) return;
    SoundFX.play('click');
    destroyActiveGame();
    activeGameId = null;
    dom.arenaModal.classList.remove('open');
    dom.arenaModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    UI.refreshScoreDisplays();
  }

  function restartActiveGame() {
    if (!activeGameInstance) return;
    SoundFX.play('click');
    UI.hideResult();
    dom.arenaPauseBtn.textContent = 'Pause';
    if (typeof activeGameInstance.restart === 'function') {
      activeGameInstance.restart();
    } else if (activeGameId) {
      launchGame(activeGameId);
    }
  }

  /* ========================================================================
     Event Binding & Initialization
     ======================================================================== */
  function bindEvents() {
    // Mobile Navigation Drawer
    dom.mobileMenuBtn.addEventListener('click', () => {
      const isOpen = dom.mobileMenu.classList.toggle('open');
      dom.mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
      dom.mobileMenu.setAttribute('aria-hidden', String(!isOpen));
    });

    dom.mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        dom.mobileMenu.classList.remove('open');
        dom.mobileMenuBtn.setAttribute('aria-expanded', 'false');
        dom.mobileMenu.setAttribute('aria-hidden', 'true');
      });
    });

    // Navbar Search Shortcut
    dom.navSearchBtn.addEventListener('click', () => {
      document.getElementById('games').scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => dom.searchInput.focus(), 320);
    });

    // Sound Toggle Buttons
    document.querySelectorAll('.sound-btn').forEach((btn) => {
      btn.addEventListener('click', () => SoundFX.toggleMute());
    });

    // Quick Play Random Game
    dom.quickPlayBtn.addEventListener('click', () => {
      const randomGame = GAMES_CATALOG[Math.floor(Math.random() * GAMES_CATALOG.length)];
      launchGame(randomGame.id);
    });

    // Search Input
    dom.searchInput.addEventListener('input', (e) => {
      currentQuery = e.target.value;
      dom.clearSearchBtn.classList.toggle('hidden', currentQuery.length === 0);
      UI.renderGamesCatalog();
    });

    dom.clearSearchBtn.addEventListener('click', () => {
      currentQuery = '';
      dom.searchInput.value = '';
      dom.clearSearchBtn.classList.add('hidden');
      UI.renderGamesCatalog();
      dom.searchInput.focus();
    });

    // Category Filter Pills
    dom.categoryFilters.addEventListener('click', (e) => {
      const pill = e.target.closest('.filter-pill');
      if (!pill) return;
      SoundFX.play('click');
      dom.categoryFilters.querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      currentFilter = pill.dataset.category;
      UI.renderGamesCatalog();
    });

    dom.resetFiltersBtn.addEventListener('click', () => {
      currentFilter = 'all';
      currentQuery = '';
      dom.searchInput.value = '';
      dom.clearSearchBtn.classList.add('hidden');
      dom.categoryFilters.querySelectorAll('.filter-pill').forEach((p) => {
        p.classList.toggle('active', p.dataset.category === 'all');
      });
      UI.renderGamesCatalog();
    });

    // Launch Game from Cards & Footer
    dom.gamesGrid.addEventListener('click', (e) => {
      const playBtn = e.target.closest('.play-game-btn');
      if (playBtn) {
        launchGame(playBtn.dataset.gameId);
      }
    });

    document.querySelectorAll('[data-launch-game]').forEach((btn) => {
      btn.addEventListener('click', () => launchGame(btn.dataset.launchGame));
    });

    // Arena Modal Controls
    dom.backToGamesBtn.addEventListener('click', closeArena);
    dom.resultBackBtn.addEventListener('click', closeArena);
    dom.arenaRestartBtn.addEventListener('click', restartActiveGame);
    dom.resultPlayAgainBtn.addEventListener('click', restartActiveGame);

    dom.arenaPauseBtn.addEventListener('click', () => {
      if (activeGameInstance && typeof activeGameInstance.togglePause === 'function') {
        SoundFX.play('click');
        activeGameInstance.togglePause();
      }
    });

    dom.arenaHelpBtn.addEventListener('click', () => {
      SoundFX.play('click');
      dom.arenaInstructions.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      dom.arenaInstructions.classList.toggle('highlight-flash');
    });

    // Close Modal on Backdrop or Escape Key
    dom.arenaModal.querySelector('.game-modal-backdrop').addEventListener('click', closeArena);
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dom.arenaModal.classList.contains('open')) {
        closeArena();
      }
    });

    // Reset All High Scores
    dom.resetAllScoresBtn.addEventListener('click', () => {
      Storage.resetAll();
      SoundFX.play('click');
      UI.toast('All saved high scores have been cleared.');
    });

    // Contact Form Submission
    dom.contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('contactName').value.trim();
      const email = document.getElementById('contactEmail').value.trim();
      const message = document.getElementById('contactMessage').value.trim();

      if (!name || !email || !message) {
        UI.toast('Please fill in all fields before sending.', true);
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        UI.toast('Please enter a valid email address.', true);
        return;
      }

      SoundFX.play('win');
      dom.contactForm.reset();
      UI.toast(`Thanks ${name}! Your transmission has been received.`);
    });

    // Active Nav Link Highlight on Scroll
    const sections = document.querySelectorAll('main section[id]');
    window.addEventListener('scroll', () => {
      const scrollY = window.scrollY + 130;
      sections.forEach((sec) => {
        const top = sec.offsetTop;
        const height = sec.offsetHeight;
        const id = sec.getAttribute('id');
        const navItem = document.querySelector(`.nav-link[href="#${id}"]`);
        if (navItem) {
          navItem.classList.toggle('active', scrollY >= top && scrollY < top + height);
        }
      });
    }, { passive: true });
  }

  // Expose Public API for Modular Games
  window.GameZone = {
    registerGame(id, factory) {
      registry[id] = factory;
    },
    sound: SoundFX,
    storage: Storage,
    launchGame
  };

  document.addEventListener('DOMContentLoaded', () => {
    cacheDom();
    if (dom.currentYear) {
      dom.currentYear.textContent = String(new Date().getFullYear());
    }
    UI.syncSoundButtons();
    UI.renderGamesCatalog();
    UI.refreshScoreDisplays();
    bindEvents();

    // Hide Preloader Smoothly
    setTimeout(() => {
      if (dom.preloader) {
        dom.preloader.classList.add('fade-out');
      }
    }, 320);
  });
})();
