/* ==========================================================================
   Number Guessing Game 2.0 — Core Application Script
   Pure Vanilla JavaScript (ES6+) | No Frameworks | LocalStorage Persistence
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Constants & Mode Definitions
     ------------------------------------------------------------------------ */

  const STORAGE_KEYS = {
    theme: "ngg_v2_theme",
    sound: "ngg_v2_sound",
    stats: "ngg_v2_stats",
    leaderboard: "ngg_v2_leaderboard",
    daily: "ngg_v2_daily",
    custom: "ngg_v2_custom"
  };

  const MODES = {
    easy: {
      id: "easy",
      label: "Easy",
      min: 1,
      max: 50,
      attempts: 10,
      multiplier: 1.0,
      basePoints: 150,
      attemptBonus: 60
    },
    medium: {
      id: "medium",
      label: "Medium",
      min: 1,
      max: 100,
      attempts: 7,
      multiplier: 1.5,
      basePoints: 225,
      attemptBonus: 90
    },
    hard: {
      id: "hard",
      label: "Hard",
      min: 1,
      max: 200,
      attempts: 5,
      multiplier: 2.25,
      basePoints: 340,
      attemptBonus: 135
    },
    expert: {
      id: "expert",
      label: "Expert",
      min: 1,
      max: 500,
      attempts: 7,
      multiplier: 2.6,
      basePoints: 390,
      attemptBonus: 155
    },
    custom: {
      id: "custom",
      label: "Custom",
      min: 1,
      max: 250,
      attempts: 8,
      multiplier: 1.5,
      basePoints: 225,
      attemptBonus: 90
    },
    daily: {
      id: "daily",
      label: "Daily",
      min: 1,
      max: 150,
      attempts: 7,
      multiplier: 2.0,
      basePoints: 300,
      attemptBonus: 120
    }
  };

  const MODE_ORDER = ["easy", "medium", "hard", "expert", "custom", "daily"];
  const HINT_PENALTY_RATE = 0.15;
  const TIMED_BONUS_RATE = 0.25;
  const MAX_LEADERBOARD_ENTRIES = 60;
  const DISPLAY_LEADERBOARD_LIMIT = 15;

  /* ------------------------------------------------------------------------
     2. Safe LocalStorage Helpers
     ------------------------------------------------------------------------ */

  function readStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (_err) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function createEmptyModeStats() {
    const map = {};
    MODE_ORDER.forEach(function (mode) {
      map[mode] = {
        played: 0,
        wins: 0,
        bestScore: 0,
        totalWinAttempts: 0
      };
    });
    return map;
  }

  function createDefaultStats() {
    return {
      totalGames: 0,
      wins: 0,
      losses: 0,
      bestScore: 0,
      currentStreak: 0,
      bestStreak: 0,
      byMode: createEmptyModeStats()
    };
  }

  function loadStats() {
    const fallback = createDefaultStats();
    const raw = readStorage(STORAGE_KEYS.stats, null);
    if (!raw || typeof raw !== "object") return fallback;

    const clean = createDefaultStats();
    clean.totalGames = Math.max(0, Number(raw.totalGames) || 0);
    clean.wins = Math.max(0, Number(raw.wins) || 0);
    clean.losses = Math.max(0, Number(raw.losses) || 0);
    clean.bestScore = Math.max(0, Number(raw.bestScore) || 0);
    clean.currentStreak = Math.max(0, Number(raw.currentStreak) || 0);
    clean.bestStreak = Math.max(0, Number(raw.bestStreak) || 0);

    if (raw.byMode && typeof raw.byMode === "object") {
      MODE_ORDER.forEach(function (mode) {
        const entry = raw.byMode[mode];
        if (entry && typeof entry === "object") {
          clean.byMode[mode] = {
            played: Math.max(0, Number(entry.played) || 0),
            wins: Math.max(0, Number(entry.wins) || 0),
            bestScore: Math.max(0, Number(entry.bestScore) || 0),
            totalWinAttempts: Math.max(0, Number(entry.totalWinAttempts) || 0)
          };
        }
      });
    }
    return clean;
  }

  function loadLeaderboard() {
    const raw = readStorage(STORAGE_KEYS.leaderboard, []);
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(function (item) {
        return (
          item &&
          typeof item === "object" &&
          MODE_ORDER.indexOf(item.mode) !== -1 &&
          Number.isFinite(Number(item.score))
        );
      })
      .map(function (item) {
        return {
          mode: item.mode,
          score: Math.max(0, Math.round(Number(item.score))),
          attemptsUsed: Math.max(1, Math.round(Number(item.attemptsUsed) || 1)),
          maxAttempts: Math.max(1, Math.round(Number(item.maxAttempts) || 1)),
          elapsedSec: Math.max(0, Number(item.elapsedSec) || 0),
          timed: Boolean(item.timed),
          timeLimit: Math.max(0, Number(item.timeLimit) || 0),
          rangeLabel: typeof item.rangeLabel === "string" ? item.rangeLabel : "",
          hintsUsed: Math.max(0, Math.round(Number(item.hintsUsed) || 0)),
          dateISO: typeof item.dateISO === "string" ? item.dateISO : ""
        };
      });
  }

  function loadCustomConfig() {
    const raw = readStorage(STORAGE_KEYS.custom, null);
    if (!raw || typeof raw !== "object") {
      return { min: 1, max: 250, attempts: 8 };
    }
    const min = Number.isInteger(raw.min) ? Math.max(0, Math.min(9997, raw.min)) : 1;
    const max = Number.isInteger(raw.max) ? Math.max(min + 2, Math.min(10000, raw.max)) : 250;
    const span = max - min + 1;
    const attempts = Number.isInteger(raw.attempts)
      ? Math.max(1, Math.min(Math.min(50, span), raw.attempts))
      : 8;
    return { min: min, max: max, attempts: attempts };
  }

  function loadDailyRecord() {
    const raw = readStorage(STORAGE_KEYS.daily, null);
    if (!raw || typeof raw !== "object" || typeof raw.date !== "string") {
      return null;
    }
    return raw;
  }

  /* ------------------------------------------------------------------------
     3. Deterministic Daily Puzzle PRNG
     ------------------------------------------------------------------------ */

  function getTodayKey(dateObj) {
    const d = dateObj || new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  function formatDisplayDate(dateKey) {
    const parts = dateKey.split("-");
    if (parts.length !== 3) return dateKey;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    try {
      return d.toLocaleDateString(undefined, {
        month: "long",
        day: "numeric",
        year: "numeric"
      });
    } catch (_err) {
      return dateKey;
    }
  }

  function formatShortDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    try {
      return d.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric"
      });
    } catch (_err) {
      return iso.slice(0, 10);
    }
  }

  function hashStringFNV1a(str) {
    let hash = 2166136261;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getDailySecretNumber(dateKey, min, max) {
    const seed = hashStringFNV1a("number-guessing-game-v2::daily::" + dateKey);
    const rand = mulberry32(seed);
    return Math.floor(rand() * (max - min + 1)) + min;
  }

  function getCountdownToMidnight() {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
    const diffSec = Math.max(0, Math.floor((next.getTime() - now.getTime()) / 1000));
    const h = String(Math.floor(diffSec / 3600)).padStart(2, "0");
    const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, "0");
    const s = String(diffSec % 60).padStart(2, "0");
    return h + ":" + m + ":" + s;
  }

  /* ------------------------------------------------------------------------
     4. Math & Formatting Utilities
     ------------------------------------------------------------------------ */

  function isPrimeNumber(n) {
    if (n <= 1) return false;
    if (n <= 3) return true;
    if (n % 2 === 0 || n % 3 === 0) return false;
    for (let i = 5; i * i <= n; i += 6) {
      if (n % i === 0 || n % (i + 2) === 0) return false;
    }
    return true;
  }

  function formatDuration(totalSeconds) {
    const sec = Math.max(0, Math.floor(totalSeconds));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function computeCustomScoring(min, max, maxAttempts) {
    const span = Math.max(3, max - min + 1);
    const optimal = Math.max(1, Math.ceil(Math.log2(span)));
    const ratio = optimal / Math.max(1, maxAttempts);
    const sizeFactor = Math.log10(span); // ~0.48 (3) to ~4 (10000)
    const rawMult = Math.max(0.5, Math.min(4.0, sizeFactor * (0.6 + ratio * 0.45)));
    const multiplier = Math.round(rawMult * 100) / 100;
    return {
      multiplier: multiplier,
      basePoints: Math.round(150 * multiplier),
      attemptBonus: Math.round(60 * multiplier)
    };
  }

  function computeScoreBreakdown(params) {
    const {
      basePoints,
      attemptBonus,
      attemptsLeft,
      elapsedSec,
      maxAttempts,
      timed,
      hintsUsed,
      won
    } = params;

    if (!won) {
      return {
        baseEfficiency: 0,
        bonus: 0,
        penalty: 0,
        finalScore: 0
      };
    }

    const baseEfficiency = basePoints + attemptsLeft * attemptBonus;

    // Speed bonus rewards quick decisions (0–150 pts, scaling gently with allowed attempts)
    const targetSec = Math.max(20, maxAttempts * 10);
    const speedRatio = Math.max(0, Math.min(1, 1 - elapsedSec / targetSec));
    const speedBonus = Math.round(150 * speedRatio);
    const timedBonus = timed ? Math.round((baseEfficiency + speedBonus) * TIMED_BONUS_RATE) : 0;
    const bonus = speedBonus + timedBonus;

    const gross = baseEfficiency + bonus;
    const penaltyRate = Math.min(0.45, hintsUsed * HINT_PENALTY_RATE);
    const penalty = Math.round(gross * penaltyRate);
    const finalScore = Math.max(10, gross - penalty);

    return {
      baseEfficiency: baseEfficiency,
      bonus: bonus,
      penalty: penalty,
      finalScore: finalScore
    };
  }

  function getProximityLabel(guess, secret, totalSpan) {
    const diff = Math.abs(guess - secret);
    if (diff === 0) return "Exact match";
    const pct = diff / Math.max(1, totalSpan);
    if (pct <= 0.03) return "Very close";
    if (pct <= 0.08) return "Close";
    if (pct <= 0.2) return "Warm";
    if (pct <= 0.4) return "Cold";
    return "Far off";
  }

  /* ------------------------------------------------------------------------
     5. Sound Engine (Web Audio API — zero external assets)
     ------------------------------------------------------------------------ */

  const SoundEngine = (function () {
    let ctx = null;
    let enabled = true;

    function getContext() {
      if (!enabled) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) {
        try {
          ctx = new AudioCtx();
        } catch (_err) {
          return null;
        }
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }

    function playTone(freq, duration, type, volume, delay) {
      const ac = getContext();
      if (!ac) return;
      try {
        const now = ac.currentTime + (delay || 0);
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = type || "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(volume || 0.08, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch (_err) {
        // Ignore audio errors on restricted devices
      }
    }

    return {
      setEnabled: function (val) {
        enabled = Boolean(val);
      },
      isEnabled: function () {
        return enabled;
      },
      click: function () {
        playTone(460, 0.05, "triangle", 0.045, 0);
      },
      low: function () {
        playTone(300, 0.11, "triangle", 0.065, 0);
        playTone(390, 0.13, "triangle", 0.065, 0.08);
      },
      high: function () {
        playTone(430, 0.11, "triangle", 0.065, 0);
        playTone(320, 0.13, "triangle", 0.065, 0.08);
      },
      error: function () {
        playTone(190, 0.14, "sawtooth", 0.045, 0);
      },
      hint: function () {
        playTone(587.33, 0.11, "sine", 0.06, 0);
        playTone(880, 0.16, "sine", 0.055, 0.09);
      },
      tick: function () {
        playTone(760, 0.04, "sine", 0.03, 0);
      },
      win: function () {
        playTone(523.25, 0.14, "triangle", 0.08, 0);
        playTone(659.25, 0.14, "triangle", 0.08, 0.1);
        playTone(783.99, 0.16, "triangle", 0.08, 0.2);
        playTone(1046.5, 0.32, "triangle", 0.09, 0.31);
      },
      lose: function () {
        playTone(311.13, 0.16, "sawtooth", 0.045, 0);
        playTone(261.63, 0.18, "sawtooth", 0.045, 0.14);
        playTone(207.65, 0.32, "sawtooth", 0.04, 0.28);
      }
    };
  })();

  /* ------------------------------------------------------------------------
     6. Confetti Canvas Celebration
     ------------------------------------------------------------------------ */

  const Confetti = (function () {
    const canvas = document.getElementById("confettiCanvas");
    const ctx = canvas ? canvas.getContext("2d") : null;
    const COLORS = ["#38bdf8", "#34d399", "#fbbf24", "#60a5fa", "#f472b6", "#f8fafc"];
    let particles = [];
    let rafId = null;

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    function stop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      particles = [];
      if (ctx && canvas) {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    }

    function step() {
      if (!ctx || !canvas) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const next = [];
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= 0.99;
        p.rot += p.vrot;
        p.alpha -= p.decay;

        if (p.alpha > 0.02 && p.y < h + 40) {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
          next.push(p);
        }
      }

      particles = next;
      if (particles.length > 0) {
        rafId = window.requestAnimationFrame(step);
      } else {
        rafId = null;
        ctx.clearRect(0, 0, w, h);
      }
    }

    function launch() {
      if (!ctx || !canvas) return;
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
      }
      resize();
      const w = window.innerWidth;
      const h = window.innerHeight;
      const count = w < 640 ? 75 : 130;

      for (let i = 0; i < count; i++) {
        const fromLeft = i % 2 === 0;
        const originX = fromLeft ? w * 0.22 : w * 0.78;
        const originY = Math.min(h * 0.38, 280);
        const angle = (fromLeft ? -0.45 : -Math.PI + 0.45) + (Math.random() - 0.5) * 0.9;
        const speed = 5 + Math.random() * 8;
        particles.push({
          x: originX + (Math.random() - 0.5) * 60,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2,
          gravity: 0.22 + Math.random() * 0.08,
          w: 6 + Math.random() * 6,
          h: 4 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.28,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          alpha: 1,
          decay: 0.006 + Math.random() * 0.006
        });
      }

      if (rafId === null) {
        rafId = window.requestAnimationFrame(step);
      }
    }

    window.addEventListener("resize", resize);
    return { launch: launch, stop: stop };
  })();

  /* ------------------------------------------------------------------------
     7. Application State
     ------------------------------------------------------------------------ */

  const state = {
    theme: "dark",
    mode: "medium",
    customConfig: loadCustomConfig(),
    stats: loadStats(),
    leaderboard: loadLeaderboard(),
    dailyRecord: loadDailyRecord(),
    lbFilter: "all",
    timed: false,
    timeLimit: 60,
    todayKey: getTodayKey(),

    // Active round
    min: 1,
    max: 100,
    lowBound: 1,
    highBound: 100,
    secretNumber: 50,
    maxAttempts: 7,
    attemptsLeft: 7,
    guesses: [], // { value, result: 'low'|'high'|'exact', proximity }
    hints: { parity: false, prime: false, range: false },
    hintValues: { parity: "", prime: "", range: "" },
    multiplier: 1.5,
    basePoints: 225,
    attemptBonus: 90,
    active: true,
    finished: false,
    won: false,
    lastResult: null,
    elapsedSec: 0,
    timerStarted: false,
    lastTickWholeSec: -1
  };

  let timerIntervalId = null;
  let dailyIntervalId = null;
  let toastTimeoutId = null;
  let confirmCallback = null;
  let lastFocusedBeforeModal = null;

  /* ------------------------------------------------------------------------
     8. Cached DOM Elements
     ------------------------------------------------------------------------ */

  const el = {
    metaThemeColor: document.getElementById("metaThemeColor"),
    soundToggleBtn: document.getElementById("soundToggleBtn"),
    soundOnIcon: document.getElementById("soundOnIcon"),
    soundOffIcon: document.getElementById("soundOffIcon"),
    themeToggleBtn: document.getElementById("themeToggleBtn"),
    sunIcon: document.getElementById("sunIcon"),
    moonIcon: document.getElementById("moonIcon"),

    topBestScore: document.getElementById("topBestScore"),
    topCurrentStreak: document.getElementById("topCurrentStreak"),
    topDailyStatus: document.getElementById("topDailyStatus"),

    modeTabs: document.querySelectorAll(".mode-tab"),
    timedToggle: document.getElementById("timedToggle"),
    timedDuration: document.getElementById("timedDuration"),
    modeDescriptor: document.getElementById("modeDescriptor"),

    customPanel: document.getElementById("customPanel"),
    customMin: document.getElementById("customMin"),
    customMax: document.getElementById("customMax"),
    customAttempts: document.getElementById("customAttempts"),
    applyCustomBtn: document.getElementById("applyCustomBtn"),
    customError: document.getElementById("customError"),

    dailyBanner: document.getElementById("dailyBanner"),
    dailyTitle: document.getElementById("dailyTitle"),
    dailyMeta: document.getElementById("dailyMeta"),
    dailyCountdown: document.getElementById("dailyCountdown"),

    attemptsLeft: document.getElementById("attemptsLeft"),
    attemptsSub: document.getElementById("attemptsSub"),
    rangeValue: document.getElementById("rangeValue"),
    spanSub: document.getElementById("spanSub"),
    guessesUsed: document.getElementById("guessesUsed"),
    hintsUsedSub: document.getElementById("hintsUsedSub"),
    timerLabel: document.getElementById("timerLabel"),
    timerValue: document.getElementById("timerValue"),
    timerSub: document.getElementById("timerSub"),
    timerMeter: document.getElementById("timerValue").parentElement,
    attemptPips: document.getElementById("attemptPips"),
    timerBarWrap: document.getElementById("timerBarWrap"),
    timerBarFill: document.getElementById("timerBarFill"),

    rangePctLabel: document.getElementById("rangePctLabel"),
    rangeActive: document.getElementById("rangeActive"),
    rangeMarkers: document.getElementById("rangeMarkers"),
    scaleMin: document.getElementById("scaleMin"),
    scaleMid: document.getElementById("scaleMid"),
    scaleMax: document.getElementById("scaleMax"),

    feedbackBox: document.getElementById("feedbackBox"),
    feedbackTag: document.getElementById("feedbackTag"),
    feedbackText: document.getElementById("feedbackText"),

    guessForm: document.getElementById("guessForm"),
    guessInput: document.getElementById("guessInput"),
    guessBtn: document.getElementById("guessBtn"),
    restartBtn: document.getElementById("restartBtn"),
    dailyShareQuickBtn: document.getElementById("dailyShareQuickBtn"),

    resultPanel: document.getElementById("resultPanel"),
    resultTitle: document.getElementById("resultTitle"),
    resultSubtitle: document.getElementById("resultSubtitle"),
    resSecret: document.getElementById("resSecret"),
    resAttempts: document.getElementById("resAttempts"),
    resTime: document.getElementById("resTime"),
    resBase: document.getElementById("resBase"),
    resBonus: document.getElementById("resBonus"),
    resPenalty: document.getElementById("resPenalty"),
    resScore: document.getElementById("resScore"),
    resRecords: document.getElementById("resRecords"),
    playAgainBtn: document.getElementById("playAgainBtn"),
    shareBtn: document.getElementById("shareBtn"),

    hintParityBtn: document.getElementById("hintParityBtn"),
    hintParityVal: document.getElementById("hintParityVal"),
    hintPrimeBtn: document.getElementById("hintPrimeBtn"),
    hintPrimeVal: document.getElementById("hintPrimeVal"),
    hintRangeBtn: document.getElementById("hintRangeBtn"),
    hintRangeVal: document.getElementById("hintRangeVal"),

    historyCount: document.getElementById("historyCount"),
    historyEmpty: document.getElementById("historyEmpty"),
    historyList: document.getElementById("historyList"),

    scoreMultLabel: document.getElementById("scoreMultLabel"),
    ruleBasePts: document.getElementById("ruleBasePts"),
    ruleAttemptPts: document.getElementById("ruleAttemptPts"),

    statBestScore: document.getElementById("statBestScore"),
    statTotalGames: document.getElementById("statTotalGames"),
    statWins: document.getElementById("statWins"),
    statLosses: document.getElementById("statLosses"),
    statWinRate: document.getElementById("statWinRate"),
    statBestStreak: document.getElementById("statBestStreak"),
    statCurrentStreakSub: document.getElementById("statCurrentStreakSub"),
    modeStatsBody: document.getElementById("modeStatsBody"),
    resetStatsBtn: document.getElementById("resetStatsBtn"),

    filterTabs: document.querySelectorAll(".filter-tab"),
    leaderboardEmpty: document.getElementById("leaderboardEmpty"),
    leaderboardTableWrap: document.getElementById("leaderboardTableWrap"),
    leaderboardBody: document.getElementById("leaderboardBody"),
    clearLeaderboardBtn: document.getElementById("clearLeaderboardBtn"),

    confirmModal: document.getElementById("confirmModal"),
    confirmTitle: document.getElementById("confirmTitle"),
    confirmMessage: document.getElementById("confirmMessage"),
    confirmCancelBtn: document.getElementById("confirmCancelBtn"),
    confirmProceedBtn: document.getElementById("confirmProceedBtn"),

    toast: document.getElementById("toast")
  };

  /* ------------------------------------------------------------------------
     9. Toast & Confirmation Modal Helpers
     ------------------------------------------------------------------------ */

  function showToast(text) {
    if (toastTimeoutId !== null) {
      window.clearTimeout(toastTimeoutId);
    }
    el.toast.textContent = text;
    el.toast.classList.remove("hidden");
    toastTimeoutId = window.setTimeout(function () {
      el.toast.classList.add("hidden");
      toastTimeoutId = null;
    }, 2600);
  }

  function openConfirmModal(title, message, confirmLabel, onConfirm) {
    lastFocusedBeforeModal = document.activeElement;
    el.confirmTitle.textContent = title;
    el.confirmMessage.textContent = message;
    el.confirmProceedBtn.textContent = confirmLabel || "Confirm";
    confirmCallback = onConfirm;
    el.confirmModal.classList.remove("hidden");
    el.confirmCancelBtn.focus();
  }

  function closeConfirmModal() {
    el.confirmModal.classList.add("hidden");
    confirmCallback = null;
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === "function") {
      lastFocusedBeforeModal.focus();
    }
  }

  /* ------------------------------------------------------------------------
     10. Theme & Sound Preferences
     ------------------------------------------------------------------------ */

  function applyTheme(theme) {
    const valid = theme === "light" ? "light" : "dark";
    state.theme = valid;
    document.documentElement.setAttribute("data-theme", valid);
    if (el.metaThemeColor) {
      el.metaThemeColor.setAttribute("content", valid === "light" ? "#f4f7fa" : "#0b111b");
    }
    const isLight = valid === "light";
    el.sunIcon.classList.toggle("hidden", isLight);
    el.moonIcon.classList.toggle("hidden", !isLight);
    el.themeToggleBtn.setAttribute(
      "aria-label",
      isLight ? "Switch to dark theme" : "Switch to light theme"
    );
    el.themeToggleBtn.setAttribute("title", isLight ? "Switch to dark theme" : "Switch to light theme");
    el.themeToggleBtn.setAttribute("aria-pressed", String(isLight));
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, valid);
    } catch (_err) {
      // Ignore storage errors
    }
  }

  function applySoundPreference(enabled) {
    const isOn = Boolean(enabled);
    SoundEngine.setEnabled(isOn);
    el.soundOnIcon.classList.toggle("hidden", !isOn);
    el.soundOffIcon.classList.toggle("hidden", isOn);
    el.soundToggleBtn.setAttribute("aria-label", isOn ? "Mute sound effects" : "Unmute sound effects");
    el.soundToggleBtn.setAttribute("title", isOn ? "Sound On" : "Sound Muted");
    el.soundToggleBtn.setAttribute("aria-pressed", String(!isOn));
    writeStorage(STORAGE_KEYS.sound, isOn);
  }

  /* ------------------------------------------------------------------------
     11. Timer Management (Leak-Free)
     ------------------------------------------------------------------------ */

  function stopRoundTimer() {
    if (timerIntervalId !== null) {
      window.clearInterval(timerIntervalId);
      timerIntervalId = null;
    }
  }

  function startRoundTimer() {
    stopRoundTimer();
    if (state.timerStarted || !state.active) return;
    state.timerStarted = true;
    const startTimestamp = Date.now() - state.elapsedSec * 1000;
    state.lastTickWholeSec = -1;

    timerIntervalId = window.setInterval(function () {
      if (!state.active) {
        stopRoundTimer();
        return;
      }
      state.elapsedSec = (Date.now() - startTimestamp) / 1000;

      if (state.timed) {
        const remaining = Math.max(0, state.timeLimit - state.elapsedSec);
        const wholeLeft = Math.ceil(remaining);
        if (wholeLeft <= 10 && wholeLeft > 0 && wholeLeft !== state.lastTickWholeSec) {
          state.lastTickWholeSec = wholeLeft;
          SoundEngine.tick();
        }
        if (remaining <= 0) {
          state.elapsedSec = state.timeLimit;
          stopRoundTimer();
          updateTimerUI();
          finishRound(false, "Time ran out!");
          return;
        }
      }

      updateTimerUI();
    }, 100);
  }

  function updateTimerUI() {
    if (state.timed) {
      const remaining = Math.max(0, state.timeLimit - state.elapsedSec);
      const ratio = state.timeLimit > 0 ? remaining / state.timeLimit : 0;
      el.timerLabel.textContent = "Time Left";
      el.timerValue.textContent = formatDuration(Math.ceil(remaining));
      el.timerSub.textContent = state.timeLimit + "s limit";
      el.timerBarWrap.classList.remove("hidden");
      el.timerBarFill.style.transform = "scaleX(" + Math.max(0, Math.min(1, ratio)) + ")";
      el.timerBarFill.classList.toggle("warning", ratio <= 0.4 && ratio > 0.2);
      el.timerBarFill.classList.toggle("danger", ratio <= 0.2);
      el.timerMeter.classList.toggle("meter-urgent", state.active && remaining <= 10);
    } else {
      el.timerLabel.textContent = "Elapsed Time";
      el.timerValue.textContent = formatDuration(state.elapsedSec);
      el.timerSub.textContent = "Untimed";
      el.timerBarWrap.classList.add("hidden");
      el.timerMeter.classList.remove("meter-urgent");
    }
  }

  function updateDailyCountdown() {
    const nowKey = getTodayKey();
    if (nowKey !== state.todayKey) {
      state.todayKey = nowKey;
      if (state.mode === "daily") {
        startNewRound("daily", false);
      }
      renderHeaderSummary();
    }
    el.dailyCountdown.textContent = getCountdownToMidnight();
  }

  function startDailyClock() {
    if (dailyIntervalId !== null) window.clearInterval(dailyIntervalId);
    updateDailyCountdown();
    dailyIntervalId = window.setInterval(updateDailyCountdown, 1000);
  }

  /* ------------------------------------------------------------------------
     12. Game Initialization & Mode Switching
     ------------------------------------------------------------------------ */

  function isDailyCompletedToday() {
    return Boolean(state.dailyRecord && state.dailyRecord.date === state.todayKey && state.dailyRecord.completed);
  }

  function getActiveModeConfig(modeId) {
    if (modeId === "custom") {
      const c = state.customConfig;
      const scoring = computeCustomScoring(c.min, c.max, c.attempts);
      return {
        id: "custom",
        label: "Custom",
        min: c.min,
        max: c.max,
        attempts: c.attempts,
        multiplier: scoring.multiplier,
        basePoints: scoring.basePoints,
        attemptBonus: scoring.attemptBonus
      };
    }
    return MODES[modeId] || MODES.medium;
  }

  function setFeedback(type, tag, text, animateShake) {
    el.feedbackBox.className = "feedback-box " + type;
    el.feedbackTag.textContent = tag;
    el.feedbackText.textContent = text;
    el.feedbackText.classList.toggle("hidden", !text);
    if (animateShake) {
      el.feedbackBox.classList.remove("shake");
      // Force reflow so rapid invalid submissions re-trigger the animation
      void el.feedbackBox.offsetWidth;
      el.feedbackBox.classList.add("shake");
    }
  }

  function startNewRound(modeId, shouldFocusInput) {
    stopRoundTimer();
    Confetti.stop();

    state.todayKey = getTodayKey();
    state.mode = MODES[modeId] ? modeId : "medium";
    const cfg = getActiveModeConfig(state.mode);

    state.min = cfg.min;
    state.max = cfg.max;
    state.lowBound = cfg.min;
    state.highBound = cfg.max;
    state.maxAttempts = cfg.attempts;
    state.attemptsLeft = cfg.attempts;
    state.multiplier = cfg.multiplier;
    state.basePoints = cfg.basePoints;
    state.attemptBonus = cfg.attemptBonus;
    state.guesses = [];
    state.hints = { parity: false, prime: false, range: false };
    state.hintValues = { parity: "", prime: "", range: "" };
    state.elapsedSec = 0;
    state.timerStarted = false;
    state.lastTickWholeSec = -1;
    state.won = false;
    state.finished = false;
    state.active = true;
    state.lastResult = null;

    // Sync tab active states & optional panels
    el.modeTabs.forEach(function (tab) {
      const isSelected = tab.dataset.mode === state.mode;
      tab.classList.toggle("active", isSelected);
      tab.setAttribute("aria-selected", String(isSelected));
    });

    el.customPanel.classList.toggle("hidden", state.mode !== "custom");
    el.dailyBanner.classList.toggle("hidden", state.mode !== "daily");
    el.dailyShareQuickBtn.classList.add("hidden");

    el.guessInput.min = String(state.min);
    el.guessInput.max = String(state.max);
    el.guessInput.value = "";
    el.guessInput.placeholder = "Enter " + state.min + "–" + state.max;

    // Update mode descriptor & scoring sidebar
    const timedText = state.timed ? " · Timed (" + state.timeLimit + "s)" : "";
    el.modeDescriptor.textContent =
      cfg.label +
      " · Numbers " +
      cfg.min +
      " to " +
      cfg.max +
      " · " +
      cfg.attempts +
      (cfg.attempts === 1 ? " attempt" : " attempts") +
      " · " +
      cfg.multiplier +
      "x score multiplier" +
      timedText;

    el.scoreMultLabel.textContent = cfg.multiplier + "x";
    el.ruleBasePts.textContent = cfg.basePoints + " pts";
    el.ruleAttemptPts.textContent = "+" + cfg.attemptBonus + " pts";

    // Handle Daily Challenge determinism & completed state restoration
    if (state.mode === "daily") {
      state.secretNumber = getDailySecretNumber(state.todayKey, state.min, state.max);
      updateDailyBannerUI();

      if (isDailyCompletedToday()) {
        restoreCompletedDailyRound();
        return;
      }
    } else {
      state.secretNumber =
        Math.floor(Math.random() * (state.max - state.min + 1)) + state.min;
    }

    el.guessInput.disabled = false;
    el.guessBtn.disabled = false;
    el.resultPanel.classList.add("hidden");
    el.restartBtn.textContent = "New Game";
    el.restartBtn.classList.toggle("hidden", state.mode === "daily");

    setFeedback(
      "neutral",
      "Ready",
      "Enter a whole number between " + state.min + " and " + state.max + " to begin.",
      false
    );

    renderRoundUI();
    renderHintsUI();
    renderHistoryUI();

    if (state.timed) {
      startRoundTimer();
    }

    if (shouldFocusInput && window.innerWidth >= 768) {
      el.guessInput.focus();
    }
  }

  function restoreCompletedDailyRound() {
    const rec = state.dailyRecord;
    state.active = false;
    state.finished = true;
    state.won = Boolean(rec.won);
    state.secretNumber = Number(rec.secret) || state.secretNumber;
    state.guesses = Array.isArray(rec.guesses) ? rec.guesses.slice() : [];
    state.attemptsLeft = Math.max(0, state.maxAttempts - (Number(rec.attemptsUsed) || 0));
    state.elapsedSec = Number(rec.elapsedSec) || 0;
    state.lowBound = state.min;
    state.highBound = state.max;

    state.guesses.forEach(function (g) {
      if (g.result === "low" && g.value + 1 > state.lowBound) {
        state.lowBound = Math.min(state.max, g.value + 1);
      } else if (g.result === "high" && g.value - 1 < state.highBound) {
        state.highBound = Math.max(state.min, g.value - 1);
      }
    });

    state.lastResult = {
      mode: "daily",
      won: state.won,
      secret: state.secretNumber,
      attemptsUsed: Number(rec.attemptsUsed) || state.guesses.length,
      maxAttempts: state.maxAttempts,
      elapsedSec: state.elapsedSec,
      score: Number(rec.score) || 0,
      baseEfficiency: Number(rec.baseEfficiency) || 0,
      bonus: Number(rec.bonus) || 0,
      penalty: Number(rec.penalty) || 0,
      hintsUsed: Number(rec.hintsUsed) || 0,
      timed: Boolean(rec.timed),
      timeLimit: Number(rec.timeLimit) || 0,
      reason: rec.reason || "",
      newBestScore: false,
      newBestStreak: false,
      isDailyReplay: true
    };

    el.guessInput.disabled = true;
    el.guessBtn.disabled = true;
    el.restartBtn.classList.add("hidden");
    el.dailyShareQuickBtn.classList.remove("hidden");

    setFeedback(
      state.won ? "win" : "loss",
      state.won ? "Daily Completed" : "Daily Finished",
      state.won
        ? "You already solved today's puzzle (" + state.secretNumber + "). Come back tomorrow for a new one."
        : "You already attempted today's puzzle. The secret number was " + state.secretNumber + ".",
      false
    );

    renderRoundUI();
    renderHintsUI();
    renderHistoryUI();
    renderResultPanel(state.lastResult);
  }

  function updateDailyBannerUI() {
    el.dailyTitle.textContent = "Daily Challenge · " + formatDisplayDate(state.todayKey);
    if (isDailyCompletedToday()) {
      const r = state.dailyRecord;
      el.dailyMeta.textContent = r.won
        ? "Solved in " + r.attemptsUsed + "/" + state.maxAttempts + " attempts · Score " + r.score + "."
        : "Attempted today · Secret was " + r.secret + ". Play another mode while you wait.";
    } else {
      el.dailyMeta.textContent =
        "Range 1–" + state.max + " · " + state.maxAttempts + " attempts · Same secret number for every player today.";
    }
  }

  /* ------------------------------------------------------------------------
     13. Gameplay Actions (Guess Submission & Smart Hints)
     ------------------------------------------------------------------------ */

  function getHintsUsedCount() {
    let count = 0;
    if (state.hints.parity) count++;
    if (state.hints.prime) count++;
    if (state.hints.range) count++;
    return count;
  }

  function handleGuessSubmit(event) {
    event.preventDefault();
    if (!state.active) return;

    const raw = el.guessInput.value.trim();

    if (raw === "") {
      SoundEngine.error();
      setFeedback("error", "Empty Input", "Please enter a whole number between " + state.min + " and " + state.max + ".", true);
      el.guessInput.focus();
      return;
    }

    // Strict integer regex prevents '12.0', '1e2', etc.
    if (!/^-?\d+$/.test(raw)) {
      SoundEngine.error();
      setFeedback("error", "Invalid Number", "Enter a valid whole number with no decimals or letters.", true);
      el.guessInput.select();
      return;
    }

    const guess = Number(raw);
    if (!Number.isSafeInteger(guess) || guess < state.min || guess > state.max) {
      SoundEngine.error();
      setFeedback("error", "Out of Range", "Your guess must be between " + state.min + " and " + state.max + ".", true);
      el.guessInput.select();
      return;
    }

    const isDuplicate = state.guesses.some(function (item) {
      return item.value === guess;
    });
    if (isDuplicate) {
      SoundEngine.error();
      setFeedback("error", "Duplicate Guess", "You already tried " + guess + ". Pick a different number.", true);
      el.guessInput.select();
      return;
    }

    if (guess < state.lowBound || guess > state.highBound) {
      SoundEngine.error();
      setFeedback(
        "error",
        "Already Ruled Out",
        "Previous clues narrowed the secret number to " + state.lowBound + "–" + state.highBound + ".",
        true
      );
      el.guessInput.select();
      return;
    }

    if (!state.timerStarted) {
      startRoundTimer();
    }

    state.attemptsLeft--;
    const span = state.max - state.min + 1;
    const proximity = getProximityLabel(guess, state.secretNumber, span);

    if (guess === state.secretNumber) {
      state.guesses.push({ value: guess, result: "exact", proximity: proximity });
      state.lowBound = guess;
      state.highBound = guess;
      el.guessInput.value = "";
      renderRoundUI();
      renderHistoryUI();
      finishRound(true, "");
      return;
    }

    if (guess < state.secretNumber) {
      state.guesses.push({ value: guess, result: "low", proximity: proximity });
      state.lowBound = Math.max(state.lowBound, Math.min(state.max, guess + 1));
      SoundEngine.low();
      setFeedback("low", "Too Low · Try Higher", "", false);
    } else {
      state.guesses.push({ value: guess, result: "high", proximity: proximity });
      state.highBound = Math.min(state.highBound, Math.max(state.min, guess - 1));
      SoundEngine.high();
      setFeedback("high", "Too High · Try Lower", "", false);
    }

    el.guessInput.value = "";
    renderRoundUI();
    renderHistoryUI();

    if (state.attemptsLeft === 0) {
      finishRound(false, "Out of attempts!");
      return;
    }

    el.guessInput.focus();
  }

  function revealHint(type) {
    if (!state.active) return;
    if (state.hints[type]) return;

    const secret = state.secretNumber;
    let text = "";

    if (type === "parity") {
      text = secret % 2 === 0 ? "Even number" : "Odd number";
    } else if (type === "prime") {
      if (secret <= 1) {
        text = "Neither prime nor composite";
      } else {
        text = isPrimeNumber(secret) ? "Prime number" : "Non-prime (composite)";
      }
    } else if (type === "range") {
      const low = state.lowBound;
      const high = state.highBound;
      const currentSpan = high - low + 1;

      if (currentSpan <= 2) {
        text = "Already narrowed to " + low + "–" + high;
      } else {
        // Compute a helpful narrowed sub-range around the secret inside active bounds
        const quarter = Math.max(1, Math.floor(currentSpan / 4));
        const half = Math.floor((low + high) / 2);

        if (currentSpan <= 8) {
          if (secret <= half) {
            text = "Between " + low + " and " + half;
            state.highBound = Math.min(state.highBound, half);
          } else {
            text = "Between " + (half + 1) + " and " + high;
            state.lowBound = Math.max(state.lowBound, half + 1);
          }
        } else {
          const hintLow = Math.max(low, secret - quarter);
          const hintHigh = Math.min(high, hintLow + quarter * 2);
          state.lowBound = Math.max(state.lowBound, hintLow);
          state.highBound = Math.min(state.highBound, hintHigh);
          text = "Between " + state.lowBound + " and " + state.highBound;
        }
      }
    }

    state.hints[type] = true;
    state.hintValues[type] = text;
    SoundEngine.hint();

    renderRoundUI();
    renderHintsUI();
    showToast("Hint revealed: " + text);
  }

  function finishRound(won, lossReason) {
    stopRoundTimer();
    state.active = false;
    state.finished = true;
    state.won = won;

    const attemptsUsed = state.guesses.length;
    const hintsUsed = getHintsUsedCount();
    const breakdown = computeScoreBreakdown({
      basePoints: state.basePoints,
      attemptBonus: state.attemptBonus,
      attemptsLeft: state.attemptsLeft,
      elapsedSec: state.elapsedSec,
      maxAttempts: state.maxAttempts,
      timed: state.timed,
      hintsUsed: hintsUsed,
      won: won
    });

    // Update statistics safely
    const prevBestScore = state.stats.bestScore;
    const prevBestStreak = state.stats.bestStreak;

    state.stats.totalGames++;
    const mStats = state.stats.byMode[state.mode];
    mStats.played++;

    if (won) {
      state.stats.wins++;
      state.stats.currentStreak++;
      if (state.stats.currentStreak > state.stats.bestStreak) {
        state.stats.bestStreak = state.stats.currentStreak;
      }
      if (breakdown.finalScore > state.stats.bestScore) {
        state.stats.bestScore = breakdown.finalScore;
      }

      mStats.wins++;
      mStats.totalWinAttempts += attemptsUsed;
      if (breakdown.finalScore > mStats.bestScore) {
        mStats.bestScore = breakdown.finalScore;
      }

      // Save to personal leaderboard (real wins only)
      state.leaderboard.push({
        mode: state.mode,
        score: breakdown.finalScore,
        attemptsUsed: attemptsUsed,
        maxAttempts: state.maxAttempts,
        elapsedSec: Math.round(state.elapsedSec * 10) / 10,
        timed: state.timed,
        timeLimit: state.timed ? state.timeLimit : 0,
        rangeLabel: state.min + "–" + state.max,
        hintsUsed: hintsUsed,
        dateISO: new Date().toISOString()
      });
      state.leaderboard.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        if (a.attemptsUsed !== b.attemptsUsed) return a.attemptsUsed - b.attemptsUsed;
        return a.elapsedSec - b.elapsedSec;
      });
      state.leaderboard = state.leaderboard.slice(0, MAX_LEADERBOARD_ENTRIES);
      writeStorage(STORAGE_KEYS.leaderboard, state.leaderboard);
    } else {
      state.stats.losses++;
      state.stats.currentStreak = 0;
    }

    writeStorage(STORAGE_KEYS.stats, state.stats);

    const newBestScore = won && breakdown.finalScore > prevBestScore;
    const newBestStreak = won && state.stats.bestStreak > prevBestStreak && state.stats.bestStreak > 1;

    // Persist Daily Challenge completion
    if (state.mode === "daily") {
      state.dailyRecord = {
        date: state.todayKey,
        completed: true,
        won: won,
        secret: state.secretNumber,
        attemptsUsed: attemptsUsed,
        maxAttempts: state.maxAttempts,
        score: breakdown.finalScore,
        baseEfficiency: breakdown.baseEfficiency,
        bonus: breakdown.bonus,
        penalty: breakdown.penalty,
        elapsedSec: Math.round(state.elapsedSec * 10) / 10,
        timed: state.timed,
        timeLimit: state.timed ? state.timeLimit : 0,
        hintsUsed: hintsUsed,
        reason: lossReason || "",
        guesses: state.guesses.slice()
      };
      writeStorage(STORAGE_KEYS.daily, state.dailyRecord);
      updateDailyBannerUI();
      el.dailyShareQuickBtn.classList.remove("hidden");
    }

    state.lastResult = {
      mode: state.mode,
      won: won,
      secret: state.secretNumber,
      attemptsUsed: attemptsUsed,
      maxAttempts: state.maxAttempts,
      elapsedSec: state.elapsedSec,
      score: breakdown.finalScore,
      baseEfficiency: breakdown.baseEfficiency,
      bonus: breakdown.bonus,
      penalty: breakdown.penalty,
      hintsUsed: hintsUsed,
      timed: state.timed,
      timeLimit: state.timed ? state.timeLimit : 0,
      reason: lossReason || "",
      newBestScore: newBestScore,
      newBestStreak: newBestStreak,
      isDailyReplay: false
    };

    el.guessInput.disabled = true;
    el.guessBtn.disabled = true;

    if (won) {
      SoundEngine.win();
      Confetti.launch();
      setFeedback(
        "win",
        "You Won!",
        "Found " + state.secretNumber + " in " + attemptsUsed + (attemptsUsed === 1 ? " attempt" : " attempts") + " for " + breakdown.finalScore + " points.",
        false
      );
    } else {
      SoundEngine.lose();
      setFeedback(
        "loss",
        lossReason || "Game Over",
        "The secret number was " + state.secretNumber + ". Try another round!",
        false
      );
    }

    renderRoundUI();
    renderHintsUI();
    renderResultPanel(state.lastResult);
    renderHeaderSummary();
    renderStatsDashboard();
    renderLeaderboard();
  }

  /* ------------------------------------------------------------------------
     14. Custom Mode Validation
     ------------------------------------------------------------------------ */

  function handleApplyCustom() {
    el.customError.classList.add("hidden");
    el.customError.textContent = "";

    const rawMin = el.customMin.value.trim();
    const rawMax = el.customMax.value.trim();
    const rawAtt = el.customAttempts.value.trim();

    if (!/^\d+$/.test(rawMin) || !/^\d+$/.test(rawMax) || !/^\d+$/.test(rawAtt)) {
      el.customError.textContent = "All custom settings must be positive whole numbers (minimum can be 0).";
      el.customError.classList.remove("hidden");
      SoundEngine.error();
      return;
    }

    const min = Number(rawMin);
    const max = Number(rawMax);
    const attempts = Number(rawAtt);

    if (min < 0 || max > 10000) {
      el.customError.textContent = "Choose numbers between 0 and 10,000.";
      el.customError.classList.remove("hidden");
      SoundEngine.error();
      return;
    }

    if (max - min < 2) {
      el.customError.textContent = "Maximum must be at least 2 greater than minimum.";
      el.customError.classList.remove("hidden");
      SoundEngine.error();
      return;
    }

    const span = max - min + 1;
    if (attempts < 1 || attempts > 50 || attempts > span) {
      el.customError.textContent =
        "Attempts must be between 1 and " + Math.min(50, span) + " for this range.";
      el.customError.classList.remove("hidden");
      SoundEngine.error();
      return;
    }

    state.customConfig = { min: min, max: max, attempts: attempts };
    writeStorage(STORAGE_KEYS.custom, state.customConfig);
    SoundEngine.click();
    startNewRound("custom", true);
    showToast("Custom game started (" + min + "–" + max + ", " + attempts + " attempts).");
  }

  /* ------------------------------------------------------------------------
     15. Rendering Functions (Safe DOM Construction)
     ------------------------------------------------------------------------ */

  function renderHeaderSummary() {
    el.topBestScore.textContent = String(state.stats.bestScore);
    el.topCurrentStreak.textContent = String(state.stats.currentStreak);
    el.topDailyStatus.textContent = isDailyCompletedToday()
      ? state.dailyRecord.won
        ? "Won"
        : "Played"
      : "Open";
  }

  function renderRoundUI() {
    const possibleCount = Math.max(1, state.highBound - state.lowBound + 1);
    const totalCount = Math.max(1, state.max - state.min + 1);
    const openPct = Math.max(1, Math.round((possibleCount / totalCount) * 100));
    const hintsUsed = getHintsUsedCount();

    el.attemptsLeft.textContent = String(state.attemptsLeft);
    el.attemptsSub.textContent = "of " + state.maxAttempts;
    el.attemptsLeft.parentElement.classList.toggle(
      "meter-urgent",
      state.active && state.attemptsLeft <= 2
    );

    el.rangeValue.textContent = state.lowBound + "–" + state.highBound;
    el.spanSub.textContent =
      possibleCount === 1 ? "1 number left" : possibleCount + " possible";

    el.guessesUsed.textContent = String(state.guesses.length);
    el.hintsUsedSub.textContent =
      hintsUsed + (hintsUsed === 1 ? " hint used" : " hints used");

    updateTimerUI();

    // Attempts pips (cap visual segments neatly if Custom allows > 20 attempts)
    el.attemptPips.textContent = "";
    const pipTotal = Math.min(state.maxAttempts, 20);
    const usedRatio =
      state.maxAttempts > 0 ? (state.maxAttempts - state.attemptsLeft) / state.maxAttempts : 0;
    const usedPips = Math.round(usedRatio * pipTotal);
    const isCritical = state.active && state.attemptsLeft <= 2;

    for (let i = 0; i < pipTotal; i++) {
      const pip = document.createElement("span");
      pip.className = "pip";
      if (i < state.maxAttempts - state.attemptsLeft && state.maxAttempts <= 20) {
        pip.classList.add("used");
      } else if (state.maxAttempts > 20 && i < usedPips) {
        pip.classList.add("used");
      } else if (isCritical) {
        pip.classList.add("critical");
      }
      el.attemptPips.appendChild(pip);
    }

    // Visual range track
    const denom = Math.max(1, state.max - state.min);
    const leftPct = Math.max(0, Math.min(100, ((state.lowBound - state.min) / denom) * 100));
    const rightPct = Math.max(0, Math.min(100, ((state.max - state.highBound) / denom) * 100));
    el.rangeActive.style.left = leftPct + "%";
    el.rangeActive.style.right = rightPct + "%";
    el.rangePctLabel.textContent = openPct + "% open";

    el.scaleMin.textContent = String(state.min);
    el.scaleMid.textContent = String(Math.floor((state.min + state.max) / 2));
    el.scaleMax.textContent = String(state.max);

    el.rangeMarkers.textContent = "";
    state.guesses.forEach(function (g) {
      const dot = document.createElement("span");
      dot.className = "range-dot " + g.result;
      const pct = Math.max(1, Math.min(99, ((g.value - state.min) / denom) * 100));
      dot.style.left = pct + "%";
      dot.title = "Guess: " + g.value + " (" + g.result + ")";
      el.rangeMarkers.appendChild(dot);
    });
  }

  function renderHintsUI() {
    const configs = [
      { key: "parity", btn: el.hintParityBtn, val: el.hintParityVal },
      { key: "prime", btn: el.hintPrimeBtn, val: el.hintPrimeVal },
      { key: "range", btn: el.hintRangeBtn, val: el.hintRangeVal }
    ];

    configs.forEach(function (item) {
      const revealed = state.hints[item.key];
      item.btn.classList.toggle("revealed", revealed);
      item.btn.disabled = revealed || !state.active;
      item.val.textContent = revealed
        ? state.hintValues[item.key]
        : state.active
          ? "Reveal clue"
          : "Round ended";
    });
  }

  function renderHistoryUI() {
    const count = state.guesses.length;
    el.historyCount.textContent = count + (count === 1 ? " guess" : " guesses");

    if (count === 0) {
      el.historyEmpty.classList.remove("hidden");
      el.historyList.classList.add("hidden");
      el.historyList.textContent = "";
      return;
    }

    el.historyEmpty.classList.add("hidden");
    el.historyList.classList.remove("hidden");
    el.historyList.textContent = "";

    // Display latest guess on top
    for (let i = count - 1; i >= 0; i--) {
      const item = state.guesses[i];
      const li = document.createElement("li");
      li.className = "history-item";

      const step = document.createElement("span");
      step.className = "history-step mono";
      step.textContent = "#" + (i + 1);

      const main = document.createElement("div");
      main.className = "history-main";

      const num = document.createElement("strong");
      num.className = "history-num mono";
      num.textContent = String(item.value);

      const prox = document.createElement("span");
      prox.className = "history-prox";
      prox.textContent = item.proximity || "";

      main.appendChild(num);
      main.appendChild(prox);

      const dir = document.createElement("span");
      dir.className = "history-dir " + item.result;
      if (item.result === "low") {
        dir.textContent = "↑ Too Low";
      } else if (item.result === "high") {
        dir.textContent = "↓ Too High";
      } else {
        dir.textContent = "✓ Exact";
      }

      li.appendChild(step);
      li.appendChild(main);
      li.appendChild(dir);
      el.historyList.appendChild(li);
    }
  }

  function renderResultPanel(res) {
    el.resultPanel.classList.remove("hidden");

    if (res.won) {
      el.resultTitle.textContent =
        res.mode === "daily" ? "Daily Challenge Solved!" : "You Guessed It!";
      el.resultSubtitle.textContent =
        "You found the number in " +
        res.attemptsUsed +
        " of " +
        res.maxAttempts +
        " attempts.";
    } else {
      el.resultTitle.textContent = res.reason || "Game Over";
      el.resultSubtitle.textContent =
        "The secret number was " + res.secret + ". Every round sharpens your strategy.";
    }

    el.resSecret.textContent = String(res.secret);
    el.resAttempts.textContent = res.attemptsUsed + " / " + res.maxAttempts;
    el.resTime.textContent = formatDuration(res.elapsedSec) + (res.timed ? " (" + res.timeLimit + "s limit)" : "");
    el.resBase.textContent = res.baseEfficiency + " pts";
    el.resBonus.textContent = "+" + res.bonus + " pts";
    el.resPenalty.textContent = res.penalty > 0 ? "−" + res.penalty + " pts" : "0 pts";
    el.resScore.textContent = res.score + " pts";

    const badges = [];
    if (res.newBestScore) badges.push("New Best Score");
    if (res.newBestStreak) badges.push("New Best Streak (" + state.stats.bestStreak + ")");
    if (badges.length > 0) {
      el.resRecords.textContent = badges.join(" · ");
      el.resRecords.classList.remove("hidden");
    } else {
      el.resRecords.classList.add("hidden");
    }

    if (res.mode === "daily") {
      el.playAgainBtn.textContent = "Play Medium Mode";
    } else {
      el.playAgainBtn.textContent = "Play Again";
    }
  }

  function renderStatsDashboard() {
    const s = state.stats;
    const winRate = s.totalGames > 0 ? Math.round((s.wins / s.totalGames) * 100) : 0;

    el.statBestScore.textContent = String(s.bestScore);
    el.statTotalGames.textContent = String(s.totalGames);
    el.statWins.textContent = String(s.wins);
    el.statLosses.textContent = String(s.losses);
    el.statWinRate.textContent = winRate + "%";
    el.statBestStreak.textContent = String(s.bestStreak);
    el.statCurrentStreakSub.textContent = "Current: " + s.currentStreak;

    el.modeStatsBody.textContent = "";
    MODE_ORDER.forEach(function (modeId) {
      const m = s.byMode[modeId];
      const tr = document.createElement("tr");

      const tdMode = document.createElement("td");
      tdMode.textContent = MODES[modeId].label;

      const tdPlayed = document.createElement("td");
      tdPlayed.className = "num";
      tdPlayed.textContent = String(m.played);

      const tdWins = document.createElement("td");
      tdWins.className = "num";
      tdWins.textContent = String(m.wins);

      const tdRate = document.createElement("td");
      tdRate.className = "num";
      tdRate.textContent = m.played > 0 ? Math.round((m.wins / m.played) * 100) + "%" : "—";

      const tdBest = document.createElement("td");
      tdBest.className = "num";
      tdBest.textContent = m.bestScore > 0 ? String(m.bestScore) : "—";

      const tdAvg = document.createElement("td");
      tdAvg.className = "num";
      tdAvg.textContent = m.wins > 0 ? (m.totalWinAttempts / m.wins).toFixed(1) : "—";

      tr.appendChild(tdMode);
      tr.appendChild(tdPlayed);
      tr.appendChild(tdWins);
      tr.appendChild(tdRate);
      tr.appendChild(tdBest);
      tr.appendChild(tdAvg);
      el.modeStatsBody.appendChild(tr);
    });
  }

  function renderLeaderboard() {
    const filter = state.lbFilter;
    const filtered = state.leaderboard.filter(function (entry) {
      if (filter === "all") return true;
      if (filter === "timed") return entry.timed;
      return entry.mode === filter;
    });

    const visible = filtered.slice(0, DISPLAY_LEADERBOARD_LIMIT);

    if (visible.length === 0) {
      el.leaderboardEmpty.classList.remove("hidden");
      el.leaderboardTableWrap.classList.add("hidden");
      el.leaderboardBody.textContent = "";
      return;
    }

    el.leaderboardEmpty.classList.add("hidden");
    el.leaderboardTableWrap.classList.remove("hidden");
    el.leaderboardBody.textContent = "";

    visible.forEach(function (entry, index) {
      const tr = document.createElement("tr");

      const tdRank = document.createElement("td");
      tdRank.className = "rank-cell mono";
      tdRank.textContent = "#" + (index + 1);

      const tdMode = document.createElement("td");
      tdMode.textContent = MODES[entry.mode].label;
      const metaParts = [];
      if (entry.rangeLabel) metaParts.push(entry.rangeLabel);
      if (entry.timed) metaParts.push("Timed " + entry.timeLimit + "s");
      if (metaParts.length > 0) {
        const sub = document.createElement("span");
        sub.className = "mode-cell-sub";
        sub.textContent = "· " + metaParts.join(" · ");
        tdMode.appendChild(sub);
      }

      const tdScore = document.createElement("td");
      tdScore.className = "num";
      tdScore.textContent = String(entry.score);

      const tdAtt = document.createElement("td");
      tdAtt.className = "num";
      tdAtt.textContent = entry.attemptsUsed + "/" + entry.maxAttempts;

      const tdTime = document.createElement("td");
      tdTime.className = "num";
      tdTime.textContent = formatDuration(entry.elapsedSec);

      const tdDate = document.createElement("td");
      tdDate.textContent = formatShortDate(entry.dateISO);

      tr.appendChild(tdRank);
      tr.appendChild(tdMode);
      tr.appendChild(tdScore);
      tr.appendChild(tdAtt);
      tr.appendChild(tdTime);
      tr.appendChild(tdDate);
      el.leaderboardBody.appendChild(tr);
    });
  }

  /* ------------------------------------------------------------------------
     16. Share Score (Web Share API + Clipboard Fallback)
     ------------------------------------------------------------------------ */

  function buildShareText(res) {
    const modeLabel = MODES[res.mode].label;
    const header =
      res.mode === "daily"
        ? "Number Guessing Game — Daily " + state.todayKey
        : "Number Guessing Game 2.0 (" + modeLabel + (res.timed ? " · Timed" : "") + ")";

    if (res.won) {
      return (
        header +
        "\nSolved in " +
        res.attemptsUsed +
        "/" +
        res.maxAttempts +
        " attempts · " +
        formatDuration(res.elapsedSec) +
        "\nScore: " +
        res.score +
        " pts" +
        (res.hintsUsed > 0 ? " (" + res.hintsUsed + " hint" + (res.hintsUsed === 1 ? "" : "s") + ")" : " (no hints)")
      );
    }

    return (
      header +
      "\nMissed the secret number after " +
      res.attemptsUsed +
      "/" +
      res.maxAttempts +
      " attempts.\nCan you beat this round?"
    );
  }

  function copyTextFallback(text) {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      return ok;
    } catch (_err) {
      return false;
    }
  }

  function handleShareScore() {
    if (!state.lastResult) return;
    const shareText = buildShareText(state.lastResult);

    if (navigator.share) {
      navigator
        .share({
          title: "Number Guessing Game 2.0",
          text: shareText
        })
        .catch(function (err) {
          // Ignore user cancel; fallback only on unexpected failure
          if (err && err.name !== "AbortError") {
            copyShareText(shareText);
          }
        });
      return;
    }

    copyShareText(shareText);
  }

  function copyShareText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard
        .writeText(text)
        .then(function () {
          showToast("Score copied to clipboard!");
        })
        .catch(function () {
          if (copyTextFallback(text)) {
            showToast("Score copied to clipboard!");
          } else {
            showToast("Could not copy score on this browser.");
          }
        });
    } else if (copyTextFallback(text)) {
      showToast("Score copied to clipboard!");
    } else {
      showToast("Could not copy score on this browser.");
    }
  }

  /* ------------------------------------------------------------------------
     17. Event Listeners
     ------------------------------------------------------------------------ */

  function bindEvents() {
    el.themeToggleBtn.addEventListener("click", function () {
      applyTheme(state.theme === "dark" ? "light" : "dark");
      SoundEngine.click();
    });

    el.soundToggleBtn.addEventListener("click", function () {
      const next = !SoundEngine.isEnabled();
      applySoundPreference(next);
      if (next) SoundEngine.click();
      showToast(next ? "Sound effects on" : "Sound effects muted");
    });

    el.modeTabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        const modeId = tab.dataset.mode;
        if (!modeId) return;
        SoundEngine.click();
        startNewRound(modeId, false);
      });
    });

    el.timedToggle.addEventListener("change", function () {
      state.timed = el.timedToggle.checked;
      el.timedDuration.disabled = !state.timed;
      SoundEngine.click();
      if (state.mode === "daily" && isDailyCompletedToday()) {
        showToast(
          state.timed
            ? "Timed mode ready for standard rounds and tomorrow's daily puzzle."
            : "Timed mode turned off."
        );
        return;
      }
      startNewRound(state.mode, false);
    });

    el.timedDuration.addEventListener("change", function () {
      const val = Number(el.timedDuration.value);
      state.timeLimit = [30, 60, 90].indexOf(val) !== -1 ? val : 60;
      SoundEngine.click();
      if (state.timed && !(state.mode === "daily" && isDailyCompletedToday())) {
        startNewRound(state.mode, false);
      }
    });

    el.applyCustomBtn.addEventListener("click", handleApplyCustom);

    [el.customMin, el.customMax, el.customAttempts].forEach(function (inp) {
      inp.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          event.preventDefault();
          handleApplyCustom();
        }
      });
    });

    el.guessForm.addEventListener("submit", handleGuessSubmit);

    el.restartBtn.addEventListener("click", function () {
      SoundEngine.click();
      if (state.mode === "daily" && isDailyCompletedToday()) {
        startNewRound("medium", true);
        return;
      }
      startNewRound(state.mode, true);
    });

    el.playAgainBtn.addEventListener("click", function () {
      SoundEngine.click();
      if (state.mode === "daily") {
        startNewRound("medium", true);
      } else {
        startNewRound(state.mode, true);
      }
    });

    el.shareBtn.addEventListener("click", handleShareScore);
    el.dailyShareQuickBtn.addEventListener("click", handleShareScore);

    el.hintParityBtn.addEventListener("click", function () {
      revealHint("parity");
    });
    el.hintPrimeBtn.addEventListener("click", function () {
      revealHint("prime");
    });
    el.hintRangeBtn.addEventListener("click", function () {
      revealHint("range");
    });

    el.filterTabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        const filter = tab.dataset.lbFilter || "all";
        state.lbFilter = filter;
        el.filterTabs.forEach(function (t) {
          const active = t === tab;
          t.classList.toggle("active", active);
          t.setAttribute("aria-selected", String(active));
        });
        SoundEngine.click();
        renderLeaderboard();
      });
    });

    el.resetStatsBtn.addEventListener("click", function () {
      openConfirmModal(
        "Reset statistics?",
        "This will permanently clear your total games, wins, losses, streaks, best score, and per-mode statistics from this browser. Your leaderboard will remain unless you clear it separately.",
        "Reset Statistics",
        function () {
          state.stats = createDefaultStats();
          writeStorage(STORAGE_KEYS.stats, state.stats);
          renderHeaderSummary();
          renderStatsDashboard();
          SoundEngine.click();
          showToast("Statistics reset.");
        }
      );
    });

    el.clearLeaderboardBtn.addEventListener("click", function () {
      if (state.leaderboard.length === 0) {
        showToast("Leaderboard is already empty.");
        return;
      }
      openConfirmModal(
        "Clear personal leaderboard?",
        "This will permanently remove all saved win records from your local leaderboard.",
        "Clear Leaderboard",
        function () {
          state.leaderboard = [];
          writeStorage(STORAGE_KEYS.leaderboard, state.leaderboard);
          renderLeaderboard();
          SoundEngine.click();
          showToast("Leaderboard cleared.");
        }
      );
    });

    el.confirmCancelBtn.addEventListener("click", closeConfirmModal);
    el.confirmProceedBtn.addEventListener("click", function () {
      const fn = confirmCallback;
      closeConfirmModal();
      if (typeof fn === "function") fn();
    });
    el.confirmModal.addEventListener("click", function (event) {
      if (event.target === el.confirmModal) {
        closeConfirmModal();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !el.confirmModal.classList.contains("hidden")) {
        closeConfirmModal();
      }
    });
  }

  /* ------------------------------------------------------------------------
     18. Boot
     ------------------------------------------------------------------------ */

  function init() {
    // Load persisted theme & sound preferences
    let savedTheme = "dark";
    try {
      const t = window.localStorage.getItem(STORAGE_KEYS.theme);
      if (t === "light" || t === "dark") savedTheme = t;
    } catch (_err) {
      savedTheme = "dark";
    }
    applyTheme(savedTheme);

    const savedSound = readStorage(STORAGE_KEYS.sound, true);
    applySoundPreference(savedSound !== false);

    // Hydrate Custom mode inputs from saved configuration
    el.customMin.value = String(state.customConfig.min);
    el.customMax.value = String(state.customConfig.max);
    el.customAttempts.value = String(state.customConfig.attempts);

    bindEvents();
    renderHeaderSummary();
    renderStatsDashboard();
    renderLeaderboard();
    startDailyClock();
    startNewRound("medium", false);
  }

  init();
})();
