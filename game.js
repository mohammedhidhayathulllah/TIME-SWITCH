const homeScreen = document.getElementById("home-screen");
const gameScreen = document.getElementById("game-screen");
const menuPlay = document.getElementById("menu-play");
const menuLevels = document.getElementById("menu-levels");
const menuHowto = document.getElementById("menu-howto");
const menuSettings = document.getElementById("menu-settings");
const menuExit = document.getElementById("menu-exit");

const modalBackdrop = document.getElementById("modal-backdrop");
const modalTitle = document.getElementById("modal-title");
const modalBody = document.getElementById("modal-body");
const modalClose = document.getElementById("modal-close");

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const levelDisplay = document.getElementById("level-display");
const shardsDisplay = document.getElementById("shards-display");
const movesDisplay = document.getElementById("moves-display");
const timeDisplay = document.getElementById("time-display");
const hpDisplay = document.getElementById("hp-display");
const scoreDisplay = document.getElementById("score-display");
const eraBadge = document.getElementById("era-badge");
const eraText = document.getElementById("era-text");

const overlay = document.getElementById("overlay");
const overlayKicker = document.getElementById("overlay-kicker");
const overlayTitle = document.getElementById("overlay-title");
const overlayDesc = document.getElementById("overlay-desc");
const overlayStats = document.getElementById("overlay-stats");
const btnNext = document.getElementById("btn-next");
const btnRetry = document.getElementById("btn-retry");
const btnOverlayHome = document.getElementById("btn-overlay-home");
const btnEra = document.getElementById("btn-era");
const btnReset = document.getElementById("btn-reset");
const btnHome = document.getElementById("btn-home");
const btnPause = document.getElementById("btn-pause");
const pauseOverlay = document.getElementById("pause-overlay");
const btnResume = document.getElementById("btn-resume");
const btnPauseRestart = document.getElementById("btn-pause-restart");
const btnPauseHowto = document.getElementById("btn-pause-howto");
const btnPauseHome = document.getElementById("btn-pause-home");
const progressFill = document.getElementById("progress-fill");
const sequenceBanner = document.getElementById("sequence-banner");

const AudioFX = {
  ctx: null,
  enabled: true,
  musicVolume: 0.5,
  musicTimer: null,
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  },
  playTone(freq, duration = 0.12, type = "sine", gainVal = 0.12, delay = 0) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  },
  click() {
    this.playTone(520, 0.06, "triangle", 0.08);
  },
  switchOk() {
    this.playTone(587.33, 0.1, "sine", 0.12, 0);
    this.playTone(880, 0.16, "sine", 0.12, 0.07);
  },
  shard() {
    this.playTone(784, 0.1, "triangle", 0.1, 0);
    this.playTone(1046.5, 0.15, "triangle", 0.1, 0.06);
  },
  tick() {
    this.playTone(920, 0.05, "square", 0.04);
  },
  success() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, 0.22, "triangle", 0.11, i * 0.08);
    });
  },
  fail() {
    this.playTone(220, 0.18, "sawtooth", 0.1, 0);
    this.playTone(146.83, 0.28, "sawtooth", 0.1, 0.12);
  },
  startMusic() {
    if (this.musicTimer) return;
    const notes = [130.81, 164.81, 196.0, 164.81];
    let step = 0;
    this.musicTimer = setInterval(() => {
      if (!this.enabled || this.musicVolume <= 0 || state.paused || gameScreen.classList.contains("hidden")) return;
      this.playTone(notes[step % notes.length], 0.45, "sine", 0.06 * this.musicVolume);
      step += 1;
    }, 600);
  },
};

const TILE = 40;
const COLS = 20; // 800 / 40
const ROWS = 12; // 480 / 40

// Legend:
// '#' = Solid Wall (both eras)
// 'P' = Present-only Wall (passable in Past)
// 'A' = Past-only Wall (passable in Present)
// 'S' = Player Start
// 'E' = Chrono Portal (Exit)
// '*' = Chrono Shard (collectible, unlocks exit)
// '1' = Magenta Switch (opens '!' gates)
// '!' = Magenta Gate
// '2' = Teal Switch (opens '@' gates)
// '@' = Teal Gate
const LEVELS = [
  {
    name: "Tutorial: Time Basics",
    timeLimit: 90,
    hint: "Step on the Magenta switch to open the gate, press Space to phase through cyan walls, grab the shard, and enter the portal.",
    map: [
      "####################",
      "#..................#",
      "#..S...1...!...P.E.#",
      "#..........#...P...#",
      "#..........#.*.P...#",
      "#..........#####...#",
      "#..................#",
      "#..................#",
      "#..................#",
      "#..................#",
      "#..................#",
      "####################",
    ],
  },
  {
    name: "First Echo",
    timeLimit: 60,
    map: [
      "####################",
      "#..................#",
      "#..S....PPPP....E..#",
      "#.......PPPP.......#",
      "#.......PPPP.......#",
      "#..##########......#",
      "#..................#",
      "#......AAAA........#",
      "#......AAAA........#",
      "#..................#",
      "#..................#",
      "####################",
    ],
  },
  {
    name: "Temporal Shards",
    timeLimit: 60,
    map: [
      "####################",
      "#S.....P...........#",
      "#......P...*.......#",
      "#..#####PPPP#######",
      "#..........A.......#",
      "#..........A.......#",
      "#..*.......A....E..#",
      "#..........A.......#",
      "#..AAAAAAAAA.......#",
      "#..................#",
      "#..................#",
      "####################",
    ],
  },
  {
    name: "Paradox Lock",
    timeLimit: 55,
    map: [
      "####################",
      "#S..P.......A.....*#",
      "#...P..1....A......#",
      "#...P..###..A..###.#",
      "#...P..#.#..A..#...#",
      "#......#.#.....#...#",
      "#..#####.#..####...#",
      "#..*.....#.........#",
      "#..PPPPPP#..AAAAA..#",
      "#........!..A...E..#",
      "#........#..A......#",
      "####################",
    ],
  },
  {
    name: "Chronos Core",
    timeLimit: 50,
    map: [
      "####################",
      "#S..P....*....A...*#",
      "#...P..1......A..2.#",
      "#...PPPP..AAAAA....#",
      "#..................#",
      "#..######..######..#",
      "#..#....P..A....#..#",
      "#..#.*..P..A..E.#..#",
      "#..#....!..@....#..#",
      "#..######..######..#",
      "#..................#",
      "####################",
    ],
  },
  {
    name: "Temporal Gauntlet",
    timeLimit: 45,
    hazards: [
      { x: 5, y: 4, minX: 4, maxX: 15, vx: 0.07, vy: 0 },
      { x: 14, y: 7, minX: 4, maxX: 15, vx: -0.07, vy: 0 },
      { x: 10, y: 2, minY: 2, maxY: 9, vx: 0, vy: 0.06 },
    ],
    lasers: [
      { x1: 6, y1: 1, x2: 6, y2: 4, minX: 5, maxX: 13, vx: 0.035 },
    ],
    map: [
      "####################",
      "#S..P..1....A..2..*#",
      "#...P.......A......#",
      "#...PPPP..AAAAA....#",
      "#.......XX.........#",
      "#..###..####..###..#",
      "#..#*...P..A...3#..#",
      "#.......TT.........#",
      "#..###..!..@..$##..#",
      "#.......#..#..#E...#",
      "#.......#..#..#....#",
      "####################",
    ],
  },
];

const state = {
  levelIndex: 0,
  era: "present", // "present" | "past"
  moves: 0,
  score: 0,
  levelScore: 0,
  player: {
    x: 1,
    y: 1,
    renderX: 1,
    renderY: 1,
    dirX: 1,
    dirY: 0,
    bumpX: 0,
    bumpY: 0,
    trail: [],
  },
  shards: [],
  collectedShards: 0,
  exit: { x: 18, y: 1 },
  grid: [],
  switches: { "1": false, "2": false, "3": false },
  hazards: [],
  lasers: [],
  hp: 3,
  invuln: 0,
  timedActive: true,
  timeLeft: null,
  timerInterval: null,
  sequence: [],
  sequenceIndex: 0,
  sequenceTimer: null,
  sequenceInterval: null,
  bursts: [],
  popups: [],
  flashAlpha: 0,
  shockwave: 0,
  tick: 0,
  paused: false,
  levelComplete: false,
  particles: Array.from({ length: 36 }, () => ({
    x: Math.random() * 800,
    y: Math.random() * 480,
    r: 1 + Math.random() * 2.2,
    vx: (Math.random() - 0.5) * 0.4,
    vy: -0.25 - Math.random() * 0.55,
    alpha: 0.25 + Math.random() * 0.55,
  })),
};

function loadLevel(index) {
  state.levelIndex = index;
  const level = LEVELS[index];
  state.grid = [];
  state.shards = [];
  state.collectedShards = 0;
  state.moves = 0;
  state.levelScore = 0;
  if (index === 0) state.score = 0;
  state.era = "present";
  state.switches = { "1": false, "2": false, "3": false };
  state.hazards = (level.hazards || []).map((h) => ({ ...h }));
  state.lasers = (level.lasers || []).map((l) => ({ ...l }));
  state.hp = 3;
  state.invuln = 0;
  state.timedActive = true;
  state.paused = false;
  pauseOverlay.classList.add("hidden");
  if (state.timerInterval) clearInterval(state.timerInterval);
  state.timeLeft = level.timeLimit ?? null;
  if (state.timeLeft !== null) {
    state.timerInterval = setInterval(() => {
      if (state.levelComplete || state.paused) return;
      state.timeLeft -= 1;
      updateHUD();
      if (state.timeLeft > 0 && state.timeLeft <= 10) AudioFX.tick();
      if (state.timeLeft <= 0) {
        clearInterval(state.timerInterval);
        AudioFX.fail();
        state.levelComplete = true;
        overlayKicker.textContent = "TIME COLLAPSE";
        overlayKicker.style.color = "var(--danger)";
        overlayTitle.textContent = "Time's Up!";
        overlayDesc.textContent = "The temporal field collapsed before you reached the portal.";
        overlayStats.innerHTML = `
          <div class="overlay-stat"><span>LEVEL</span><strong>${LEVELS[state.levelIndex].name}</strong></div>
          <div class="overlay-stat"><span>MOVES</span><strong>${state.moves}</strong></div>
          <div class="overlay-stat overlay-stat-highlight"><span>SCORE</span><strong>${state.score} pts</strong></div>
        `;
        btnNext.style.display = "none";
        overlay.classList.remove("hidden");
      }
    }, 1000);
  }
  state.sequence = [];
  state.sequenceIndex = 0;
  if (state.sequenceTimer) clearTimeout(state.sequenceTimer);
  if (state.sequenceInterval) clearInterval(state.sequenceInterval);
  state.bursts = [];
  state.popups = [];
  state.levelComplete = false;
  state.paused = false;
  pauseOverlay.classList.add("hidden");
  btnPause.textContent = "⏸ Pause";
  btnNext.style.display = "inline-block";
  state.flashAlpha = 0;

  for (let r = 0; r < ROWS; r++) {
    const row = [];
    const line = level.map[r] || "";
    for (let c = 0; c < COLS; c++) {
      const ch = line[c] || "#";
      if (ch === "S") {
        state.player.x = c;
        state.player.y = r;
        state.player.renderX = c;
        state.player.renderY = r;
        state.player.dirX = 1;
        state.player.dirY = 0;
        state.player.bumpX = 0;
        state.player.bumpY = 0;
        state.player.trail = [];
        row.push(".");
      } else if (ch === "E") {
        state.exit = { x: c, y: r };
        row.push(".");
      } else if (ch === "*") {
        state.shards.push({ x: c, y: r, collected: false });
        row.push(".");
      } else {
        row.push(ch);
      }
    }
    state.grid.push(row);
  }

  overlay.classList.add("hidden");
  setupSwitchSequence();
  updateHUD();
}

function setupSwitchSequence() {
  const presentSwitches = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = state.grid[r][c];
      if ((ch === "1" || ch === "2" || ch === "3") && !presentSwitches.includes(ch)) {
        presentSwitches.push(ch);
      }
    }
  }

  if (presentSwitches.length === 0) {
    sequenceBanner.classList.add("hidden");
    return;
  }

  // Shuffle to create a random switch sequence
  state.sequence = [...presentSwitches].sort(() => Math.random() - 0.5);
  state.sequenceIndex = 0;

  const chips = state.sequence
    .map((id) => {
      const label = id === "1" ? "MAGENTA" : id === "2" ? "TEAL" : "GOLD";
      return `<span class="seq-chip seq-${id}">${label}</span>`;
    })
    .join("<span>→</span>");

  const hintText = LEVELS[state.levelIndex].hint;
  let remaining = hintText ? 5 : 3;

  const renderBanner = () => {
    sequenceBanner.innerHTML = hintText
      ? `<span>${hintText} (${remaining}s)</span>`
      : `<span>MEMORIZE ORDER (${remaining}s):</span>${chips}`;
  };

  renderBanner();
  sequenceBanner.classList.remove("hidden");

  state.sequenceInterval = setInterval(() => {
    remaining -= 1;
    if (remaining > 0) {
      renderBanner();
    } else {
      clearInterval(state.sequenceInterval);
      sequenceBanner.classList.add("hidden");
    }
  }, 1000);
}

function updateHUD() {
  levelDisplay.textContent = `${state.levelIndex + 1} / ${LEVELS.length}`;
  shardsDisplay.textContent = `${state.collectedShards} / ${state.shards.length}`;
  movesDisplay.textContent = String(state.moves);
  timeDisplay.textContent = state.timeLeft !== null ? `${state.timeLeft}s` : "∞";
  timeDisplay.classList.toggle("time-low", state.timeLeft !== null && state.timeLeft <= 10);
  hpDisplay.textContent = String(state.hp);
  scoreDisplay.textContent = String(state.score);
  eraText.textContent = state.era.toUpperCase();
  eraBadge.className = `era-badge era-${state.era}`;

  const totalGoals = state.shards.length + state.sequence.length;
  const doneGoals = state.collectedShards + state.sequenceIndex;
  const pct = totalGoals > 0 ? Math.round((doneGoals / totalGoals) * 100) : 0;
  progressFill.style.width = `${pct}%`;
}

function isBlocked(x, y, era) {
  if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return true;
  const cell = state.grid[y][x];
  if (cell === "#") return true;
  if (cell === "P" && era === "present") return true;
  if (cell === "A" && era === "past") return true;
  if (cell === "!" && !state.switches["1"]) return true;
  if (cell === "@" && !state.switches["2"]) return true;
  if (cell === "$" && !state.switches["3"]) return true;
  if (cell === "T" && state.timedActive) return true;
  return false;
}

function addScore(points) {
  state.levelScore = Math.max(0, state.levelScore + points);
  state.score = Math.max(0, state.score + points);
  state.popups.push({
    x: state.player.x * TILE + TILE / 2,
    y: state.player.y * TILE,
    text: points >= 0 ? `+${points}` : `${points}`,
    color: points >= 0 ? "52, 211, 153" : "248, 113, 113",
    alpha: 1,
  });
  updateHUD();
}

function damagePlayer(amount = 1) {
  if (state.invuln > 0 || state.levelComplete) return;
  state.hp = Math.max(0, state.hp - amount);
  state.invuln = 45;
  state.flashAlpha = 0.4;
  spawnBurst(state.player.x, state.player.y, "248, 113, 113");
  AudioFX.fail();
  addScore(-75);

  if (state.hp <= 0) {
    state.levelComplete = true;
    if (state.timerInterval) clearInterval(state.timerInterval);
    overlayKicker.textContent = "TIMELINE INTEGRITY LOST";
    overlayKicker.style.color = "var(--danger)";
    overlayTitle.textContent = "Defeated";
    overlayDesc.textContent = "Your temporal integrity reached zero. Try again!";
    overlayStats.innerHTML = `
      <div class="overlay-stat"><span>LEVEL</span><strong>${LEVELS[state.levelIndex].name}</strong></div>
      <div class="overlay-stat"><span>MOVES</span><strong>${state.moves}</strong></div>
      <div class="overlay-stat overlay-stat-highlight"><span>SCORE</span><strong>${state.score} pts</strong></div>
    `;
    btnNext.style.display = "none";
    overlay.classList.remove("hidden");
  }
}

function spawnBurst(gx, gy, color) {
  const cx = gx * TILE + TILE / 2;
  const cy = gy * TILE + TILE / 2;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const speed = 1.2 + Math.random() * 2;
    state.bursts.push({
      x: cx,
      y: cy,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      alpha: 1,
      color,
    });
  }
}

function togglePause() {
  if (state.levelComplete || gameScreen.classList.contains("hidden")) return;
  state.paused = !state.paused;
  pauseOverlay.classList.toggle("hidden", !state.paused);
  btnPause.textContent = state.paused ? "▶ Resume" : "⏸ Pause";
}

function switchEra() {
  if (state.levelComplete || state.paused) return;
  const nextEra = state.era === "present" ? "past" : "present";
  // Prevent switching if player is standing inside a tile that becomes solid
  if (isBlocked(state.player.x, state.player.y, nextEra)) {
    state.flashAlpha = 0.25;
    return;
  }
  state.era = nextEra;
  state.flashAlpha = 0.35;
  state.shockwave = 1;
  updateHUD();
}

function movePlayer(dx, dy) {
  if (state.levelComplete || state.paused) return;
  state.player.dirX = dx;
  state.player.dirY = dy;

  const nx = state.player.x + dx;
  const ny = state.player.y + dy;
  if (isBlocked(nx, ny, state.era)) {
    state.player.bumpX = dx * 0.18;
    state.player.bumpY = dy * 0.18;
    return;
  }

  state.player.trail.push({ x: state.player.renderX, y: state.player.renderY, alpha: 0.45 });
  if (state.player.trail.length > 6) state.player.trail.shift();

  state.player.x = nx;
  state.player.y = ny;
  state.moves += 1;

  for (const shard of state.shards) {
    if (!shard.collected && shard.x === nx && shard.y === ny) {
      shard.collected = true;
      state.collectedShards += 1;
      addScore(100);
      AudioFX.shard();
      spawnBurst(nx, ny, "232, 121, 249");
    }
  }

  const stepped = state.grid[ny][nx];
  if (stepped === "X") {
    damagePlayer(1);
  }
  if ((stepped === "1" || stepped === "2" || stepped === "3") && !state.switches[stepped]) {
    const expected = state.sequence[state.sequenceIndex];
    if (!expected || stepped === expected) {
      state.switches[stepped] = true;
      state.sequenceIndex += 1;
      addScore(150);
      AudioFX.switchOk();
      const color =
        stepped === "1" ? "236, 72, 153" : stepped === "2" ? "45, 212, 191" : "251, 191, 36";
      spawnBurst(nx, ny, color);
    } else {
      // Wrong order: reset switches, apply penalty, and briefly warn
      state.switches = { "1": false, "2": false, "3": false };
      state.sequenceIndex = 0;
      addScore(-50);
      AudioFX.fail();
      spawnBurst(nx, ny, "248, 113, 113");
      sequenceBanner.innerHTML = `<span style="color:#f87171">WRONG ORDER — SWITCHES RESET</span>`;
      sequenceBanner.classList.remove("hidden");
      if (state.sequenceTimer) clearTimeout(state.sequenceTimer);
  if (state.sequenceInterval) clearInterval(state.sequenceInterval);
      state.sequenceTimer = setTimeout(() => {
        sequenceBanner.classList.add("hidden");
      }, 1800);
    }
  }

  updateHUD();

  const allShardsCollected = state.collectedShards === state.shards.length;
  if (allShardsCollected && nx === state.exit.x && ny === state.exit.y) {
    state.levelComplete = true;
    showOverlay();
  }
}

function showOverlay() {
  if (state.timerInterval) clearInterval(state.timerInterval);
  AudioFX.success();
  const speedBonus = state.timeLeft !== null ? state.timeLeft * 10 : 0;
  if (speedBonus > 0) addScore(speedBonus);

  const isLast = state.levelIndex === LEVELS.length - 1;
  overlayKicker.textContent = isLast ? "ALL TIMELINES STABILIZED" : "TEMPORAL SYNC COMPLETE";
  overlayKicker.style.color = "var(--success)";
  overlayTitle.textContent = isLast ? "Victory!" : `Level ${state.levelIndex + 1} Cleared`;
  overlayDesc.textContent = isLast
    ? `You mastered all ${LEVELS.length} temporal puzzles!`
    : `Completed "${LEVELS[state.levelIndex].name}"`;
  overlayStats.innerHTML = `
    <div class="overlay-stat"><span>MOVES</span><strong>${state.moves}</strong></div>
    <div class="overlay-stat"><span>TIME LEFT</span><strong>${state.timeLeft ?? 0}s</strong></div>
    <div class="overlay-stat"><span>LEVEL SCORE</span><strong>${state.levelScore} pts</strong></div>
    <div class="overlay-stat"><span>SPEED BONUS</span><strong>+${speedBonus} pts</strong></div>
    <div class="overlay-stat overlay-stat-highlight"><span>FINAL SCORE</span><strong>${state.score} pts</strong></div>
  `;
  btnNext.style.display = isLast ? "none" : "inline-block";
  overlay.classList.remove("hidden");
}

window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
    e.preventDefault();
  }
  if (e.repeat) return;

  if (e.code === "ArrowUp" || e.code === "KeyW") movePlayer(0, -1);
  else if (e.code === "ArrowDown" || e.code === "KeyS") movePlayer(0, 1);
  else if (e.code === "ArrowLeft" || e.code === "KeyA") movePlayer(-1, 0);
  else if (e.code === "ArrowRight" || e.code === "KeyD") movePlayer(1, 0);
  else if (e.code === "Space") switchEra();
  else if (e.code === "KeyP" || e.code === "Escape") togglePause();
  else if (e.code === "KeyR") loadLevel(state.levelIndex);
});

btnEra.addEventListener("click", switchEra);
btnReset.addEventListener("click", () => loadLevel(state.levelIndex));
btnPause.addEventListener("click", togglePause);
btnResume.addEventListener("click", togglePause);
btnPauseRestart.addEventListener("click", () => loadLevel(state.levelIndex));
btnPauseHowto.addEventListener("click", () => menuHowto.click());
btnPauseHome.addEventListener("click", showHome);
btnRetry.addEventListener("click", () => loadLevel(state.levelIndex));
btnOverlayHome.addEventListener("click", showHome);
btnNext.addEventListener("click", () => {
  if (state.levelIndex + 1 < LEVELS.length) {
    loadLevel(state.levelIndex + 1);
  }
});

function drawRoundedRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function drawGlowingClock(cx, cy, radius, isPresent) {
  const color = isPresent ? "56, 189, 248" : "245, 158, 11";
  const dir = isPresent ? 1 : -1;

  ctx.save();
  ctx.translate(cx, cy);

  // Outer holographic ring
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(${color}, 0.14)`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Inner dashed ring
  ctx.save();
  ctx.rotate(state.tick * 0.15 * dir);
  ctx.setLineDash([6, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(${color}, 0.12)`;
  ctx.stroke();
  ctx.restore();

  // Clock ticks
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (radius * 0.86), Math.sin(a) * (radius * 0.86));
    ctx.lineTo(Math.cos(a) * (radius * 0.94), Math.sin(a) * (radius * 0.94));
    ctx.strokeStyle = `rgba(${color}, 0.2)`;
    ctx.lineWidth = i % 3 === 0 ? 2 : 1;
    ctx.stroke();
  }

  // Hour & Minute hands
  const minAngle = state.tick * 0.45 * dir;
  const hourAngle = state.tick * 0.08 * dir;

  ctx.strokeStyle = `rgba(${color}, 0.25)`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(minAngle) * (radius * 0.65), Math.sin(minAngle) * (radius * 0.65));
  ctx.stroke();

  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(hourAngle) * (radius * 0.42), Math.sin(hourAngle) * (radius * 0.42));
  ctx.stroke();

  ctx.restore();
}

function drawTimeParticles(isPresent) {
  const color = isPresent ? "56, 189, 248" : "245, 158, 11";
  const dir = isPresent ? 1 : -1;

  for (const p of state.particles) {
    p.x += p.vx;
    p.y += p.vy * dir;

    if (p.y < -10) p.y = canvas.height + 10;
    if (p.y > canvas.height + 10) p.y = -10;
    if (p.x < -10) p.x = canvas.width + 10;
    if (p.x > canvas.width + 10) p.x = -10;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${color}, ${p.alpha})`;
    ctx.fill();
  }
}

function render() {
  if (!state.paused) {
    state.tick += 0.05;
    if (state.invuln > 0) state.invuln -= 1;
    state.timedActive = Math.floor(state.tick / 6) % 2 === 0;
  }
  const isPresent = state.era === "present";

  // Background
  ctx.fillStyle = isPresent ? "#080f1e" : "#151008";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Atmospheric radial glow
  const atm = ctx.createRadialGradient(
    canvas.width / 2,
    canvas.height / 2,
    40,
    canvas.width / 2,
    canvas.height / 2,
    460
  );
  atm.addColorStop(0, isPresent ? "rgba(56, 189, 248, 0.1)" : "rgba(245, 158, 11, 0.1)");
  atm.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = atm;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Glowing background clocks
  drawGlowingClock(220, 240, 130, isPresent);
  drawGlowingClock(590, 240, 95, isPresent);

  // Floating time particles
  drawTimeParticles(isPresent);

  // Subtle grid
  if (settings.showGrid) {
    ctx.strokeStyle = isPresent ? "rgba(56, 189, 248, 0.07)" : "rgba(245, 158, 11, 0.07)";
    ctx.lineWidth = 1;
    for (let c = 0; c <= COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(c * TILE, 0);
      ctx.lineTo(c * TILE, canvas.height);
      ctx.stroke();
    }
    for (let r = 0; r <= ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * TILE);
      ctx.lineTo(canvas.width, r * TILE);
      ctx.stroke();
    }
  }

  // Tiles
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = state.grid[r][c];
      const px = c * TILE;
      const py = r * TILE;

      if (cell === "#") {
        ctx.fillStyle = "#1e293b";
        drawRoundedRect(px + 2, py + 2, TILE - 4, TILE - 4, 6);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
        ctx.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
      } else if (cell === "P") {
        if (isPresent) {
          ctx.fillStyle = "rgba(56, 189, 248, 0.28)";
          drawRoundedRect(px + 3, py + 3, TILE - 6, TILE - 6, 6);
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
        } else {
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
          ctx.strokeRect(px + 5, py + 5, TILE - 10, TILE - 10);
          ctx.restore();
        }
      } else if (cell === "A") {
        if (!isPresent) {
          ctx.fillStyle = "rgba(245, 158, 11, 0.28)";
          drawRoundedRect(px + 3, py + 3, TILE - 6, TILE - 6, 6);
          ctx.strokeStyle = "#f59e0b";
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
        } else {
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = "rgba(245, 158, 11, 0.28)";
          ctx.strokeRect(px + 5, py + 5, TILE - 10, TILE - 10);
          ctx.restore();
        }
      } else if (cell === "1" || cell === "2" || cell === "3") {
        const active = state.switches[cell];
        const rgb =
          cell === "1" ? "236, 72, 153" : cell === "2" ? "45, 212, 191" : "251, 191, 36";
        const cx = px + TILE / 2;
        const cy = py + TILE / 2;
        const pulse = active ? 13 : 10 + Math.sin(state.tick * 3) * 1.8;

        ctx.beginPath();
        ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${active ? 0.35 : 0.16})`;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = `rgb(${rgb})`;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, active ? 6 : 4, 0, Math.PI * 2);
        ctx.fillStyle = active ? "#ffffff" : `rgb(${rgb})`;
        ctx.fill();
      } else if (cell === "X") {
        const pulse = 0.22 + Math.sin(state.tick * 3) * 0.1;
        ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
        drawRoundedRect(px + 2, py + 2, TILE - 4, TILE - 4, 6);
        ctx.strokeStyle = "rgba(244, 63, 94, 0.7)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
      } else if (cell === "T") {
        if (state.timedActive) {
          ctx.fillStyle = "rgba(168, 85, 247, 0.35)";
          drawRoundedRect(px + 3, py + 3, TILE - 6, TILE - 6, 6);
          ctx.strokeStyle = "#a855f7";
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
        } else {
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = "rgba(168, 85, 247, 0.3)";
          ctx.strokeRect(px + 5, py + 5, TILE - 10, TILE - 10);
          ctx.restore();
        }
      } else if (cell === "!" || cell === "@" || cell === "$") {
        const open =
          cell === "!"
            ? state.switches["1"]
            : cell === "@"
              ? state.switches["2"]
              : state.switches["3"];
        const rgb =
          cell === "!" ? "236, 72, 153" : cell === "@" ? "45, 212, 191" : "251, 191, 36";
        if (!open) {
          ctx.fillStyle = `rgba(${rgb}, 0.26)`;
          drawRoundedRect(px + 3, py + 3, TILE - 6, TILE - 6, 6);
          ctx.strokeStyle = `rgb(${rgb})`;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
        } else {
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = `rgba(${rgb}, 0.25)`;
          ctx.strokeRect(px + 6, py + 6, TILE - 12, TILE - 12);
          ctx.restore();
        }
      }
    }
  }

  // Exit Portal
  const exitUnlocked = state.collectedShards === state.shards.length;
  const ex = state.exit.x * TILE + TILE / 2;
  const ey = state.exit.y * TILE + TILE / 2;
  const pulse = 13 + Math.sin(state.tick * 2) * 2.5;

  ctx.beginPath();
  ctx.arc(ex, ey, pulse, 0, Math.PI * 2);
  ctx.fillStyle = exitUnlocked ? "rgba(52, 211, 153, 0.22)" : "rgba(148, 163, 184, 0.12)";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = exitUnlocked ? "#34d399" : "#64748b";
  ctx.stroke();

  // Shards
  for (const shard of state.shards) {
    if (shard.collected) continue;
    const sx = shard.x * TILE + TILE / 2;
    const sy = shard.y * TILE + TILE / 2 + Math.sin(state.tick * 2.5 + shard.x) * 2;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "#e879f9";
    ctx.shadowColor = "#e879f9";
    ctx.shadowBlur = 12;
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
  }

  // Smooth player interpolation & bump decay
  state.player.renderX += (state.player.x - state.player.renderX) * 0.28;
  state.player.renderY += (state.player.y - state.player.renderY) * 0.28;
  state.player.bumpX *= 0.78;
  state.player.bumpY *= 0.78;

  // Player motion trail
  for (let i = state.player.trail.length - 1; i >= 0; i--) {
    const t = state.player.trail[i];
    t.alpha *= 0.88;
    if (t.alpha < 0.03) {
      state.player.trail.splice(i, 1);
      continue;
    }
    ctx.beginPath();
    ctx.arc(t.x * TILE + TILE / 2, t.y * TILE + TILE / 2, 9, 0, Math.PI * 2);
    ctx.fillStyle = isPresent
      ? `rgba(56, 189, 248, ${t.alpha * 0.5})`
      : `rgba(245, 158, 11, ${t.alpha * 0.5})`;
    ctx.fill();
  }

  // Player character
  const bob = Math.sin(state.tick * 2.5) * 1.4;
  const plx = (state.player.renderX + state.player.bumpX) * TILE + TILE / 2;
  const ply = (state.player.renderY + state.player.bumpY) * TILE + TILE / 2 + bob;

  ctx.save();
  ctx.translate(plx, ply);

  // Rotating outer energy ring
  ctx.save();
  ctx.rotate(state.tick * (isPresent ? 1.2 : -1.2));
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.strokeStyle = isPresent ? "rgba(56, 189, 248, 0.75)" : "rgba(245, 158, 11, 0.75)";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  // Core body
  ctx.beginPath();
  ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
  ctx.fillStyle = isPresent ? "#38bdf8" : "#f59e0b";
  ctx.shadowColor = isPresent ? "#38bdf8" : "#f59e0b";
  ctx.shadowBlur = 16;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  // Directional visor
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(state.player.dirX * 4.5, state.player.dirY * 4.5, 3, 0, Math.PI * 2);
  ctx.fillStyle = "#060913";
  ctx.fill();

  ctx.restore();

  // Moving hazards
  for (const h of state.hazards) {
    if (!state.levelComplete && !state.paused) {
      h.x += h.vx;
      h.y += h.vy;
      if (h.vx !== 0 && (h.x <= h.minX || h.x >= h.maxX)) h.vx *= -1;
      if (h.vy !== 0 && (h.y <= h.minY || h.y >= h.maxY)) h.vy *= -1;

      const dist = Math.hypot(h.x - state.player.renderX, h.y - state.player.renderY);
      if (dist < 0.55) {
        damagePlayer(1);
      }
    }

    const hx = h.x * TILE + TILE / 2;
    const hy = h.y * TILE + TILE / 2;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(state.tick * 2);
    ctx.fillStyle = "#f43f5e";
    ctx.shadowColor = "#f43f5e";
    ctx.shadowBlur = 14;
    ctx.fillRect(-8, -8, 16, 16);
    ctx.restore();
  }

  // Moving laser barriers
  for (const l of state.lasers) {
    if (!state.levelComplete && !state.paused) {
      l.x1 += l.vx;
      l.x2 += l.vx;
      if (l.x1 <= l.minX || l.x1 >= l.maxX) l.vx *= -1;

      const px = state.player.renderX;
      const py = state.player.renderY;
      if (Math.abs(px - l.x1) < 0.35 && py >= l.y1 - 0.3 && py <= l.y2 + 0.3) {
        damagePlayer(1);
      }
    }

    const lx1 = l.x1 * TILE + TILE / 2;
    const ly1 = l.y1 * TILE + TILE / 2;
    const ly2 = l.y2 * TILE + TILE / 2;
    ctx.save();
    ctx.strokeStyle = "#f43f5e";
    ctx.shadowColor = "#f43f5e";
    ctx.shadowBlur = 14;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(lx1, ly1);
    ctx.lineTo(lx1, ly2);
    ctx.stroke();
    ctx.restore();
  }

  // Activation particle bursts
  for (let i = state.bursts.length - 1; i >= 0; i--) {
    const b = state.bursts[i];
    b.x += b.vx;
    b.y += b.vy;
    b.alpha *= 0.9;
    if (b.alpha < 0.04) {
      state.bursts.splice(i, 1);
      continue;
    }
    ctx.beginPath();
    ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${b.color}, ${b.alpha})`;
    ctx.fill();
  }

  // Floating score popups
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const pop = state.popups[i];
    pop.y -= 0.7;
    pop.alpha *= 0.96;
    if (pop.alpha < 0.05) {
      state.popups.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.font = "bold 14px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = `rgba(${pop.color}, ${pop.alpha})`;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }

  // Era switch shockwave ring
  if (state.shockwave > 0.01) {
    const radius = (1 - state.shockwave) * 140 + 16;
    ctx.beginPath();
    ctx.arc(plx, ply, radius, 0, Math.PI * 2);
    ctx.strokeStyle = isPresent
      ? `rgba(56, 189, 248, ${state.shockwave * 0.6})`
      : `rgba(245, 158, 11, ${state.shockwave * 0.6})`;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    state.shockwave *= 0.9;
  }

  // Era switch flash
  if (settings.eraFlash && state.flashAlpha > 0.01) {
    ctx.fillStyle = isPresent
      ? `rgba(56, 189, 248, ${state.flashAlpha})`
      : `rgba(245, 158, 11, ${state.flashAlpha})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    state.flashAlpha *= 0.86;
  }

  requestAnimationFrame(render);
}

const settings = {
  eraFlash: true,
  showGrid: true,
};

function showHome() {
  if (state.timerInterval) clearInterval(state.timerInterval);
  if (state.sequenceTimer) clearTimeout(state.sequenceTimer);
  if (state.sequenceInterval) clearInterval(state.sequenceInterval);
  state.paused = false;
  overlay.classList.add("hidden");
  pauseOverlay.classList.add("hidden");
  btnPause.textContent = "⏸ Pause";
  gameScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
}

function startGame(levelIndex = 0) {
  AudioFX.init();
  AudioFX.startMusic();
  homeScreen.classList.add("hidden");
  modalBackdrop.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  loadLevel(levelIndex);
}

function openModal(title, htmlContent) {
  modalTitle.textContent = title;
  modalBody.innerHTML = htmlContent;
  modalBackdrop.classList.remove("hidden");
}

function closeModal() {
  modalBackdrop.classList.add("hidden");
}

menuPlay.addEventListener("click", () => startGame(0));
btnHome.addEventListener("click", showHome);
modalClose.addEventListener("click", closeModal);
modalBackdrop.addEventListener("click", (e) => {
  if (e.target === modalBackdrop) closeModal();
});

menuLevels.addEventListener("click", () => {
  const buttons = LEVELS.map(
    (lvl, idx) => `
      <button class="level-tile" data-level="${idx}" type="button">
        <span class="level-num">LEVEL ${idx + 1}</span>
        <span class="level-name">${lvl.name}</span>
      </button>
    `
  ).join("");
  openModal("Level Selection", `<div class="level-grid">${buttons}</div>`);
  modalBody.querySelectorAll(".level-tile").forEach((btn) => {
    btn.addEventListener("click", () => startGame(Number(btn.dataset.level)));
  });
});

menuHowto.addEventListener("click", () => {
  openModal(
    "How to Play",
    `
      <p><strong>Move:</strong> Use <kbd>WASD</kbd> or <kbd>Arrow Keys</kbd> to navigate the grid.</p>
      <p><strong>Switch Era:</strong> Press <kbd>Space</kbd> to shift between <strong>PRESENT</strong> (cyan) and <strong>PAST</strong> (amber).</p>
      <p><strong>Phased Barriers:</strong> Cyan walls are solid in the Present and passable in the Past. Amber walls are solid in the Past and passable in the Present.</p>
      <p><strong>Chrono Shards:</strong> Collect all purple shards in a level to unlock the emerald Chrono Portal.</p>
    `
  );
});

menuSettings.addEventListener("click", () => {
  openModal(
    "Settings",
    `
      <label class="setting-row">
        <span>Sound Effects</span>
        <input id="opt-sound" type="checkbox" ${AudioFX.enabled ? "checked" : ""} />
      </label>
      <label class="setting-row">
        <span>Music Volume</span>
        <input id="opt-music-vol" type="range" min="0" max="100" value="${Math.round(AudioFX.musicVolume * 100)}" />
      </label>
      <label class="setting-row">
        <span>Era Switch Flash</span>
        <input id="opt-flash" type="checkbox" ${settings.eraFlash ? "checked" : ""} />
      </label>
      <label class="setting-row">
        <span>Show Temporal Grid</span>
        <input id="opt-grid" type="checkbox" ${settings.showGrid ? "checked" : ""} />
      </label>
    `
  );
  document.getElementById("opt-sound").addEventListener("change", (e) => {
    AudioFX.enabled = e.target.checked;
  });
  document.getElementById("opt-music-vol").addEventListener("input", (e) => {
    AudioFX.musicVolume = Number(e.target.value) / 100;
  });
  document.getElementById("opt-flash").addEventListener("change", (e) => {
    settings.eraFlash = e.target.checked;
  });
  document.getElementById("opt-grid").addEventListener("change", (e) => {
    settings.showGrid = e.target.checked;
  });
});

menuExit.addEventListener("click", () => {
  openModal(
    "Exit Game",
    `
      <p>Thank you for playing <strong>TIME SWITCH</strong>. You can close this browser tab or return to the main menu.</p>
      <button id="btn-exit-return" class="btn btn-primary" type="button">Return to Home</button>
    `
  );
  document.getElementById("btn-exit-return").addEventListener("click", closeModal);
});

// Mobile D-pad & swipe controls
document.querySelectorAll(".dpad-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const dir = btn.dataset.dir;
    if (dir === "up") movePlayer(0, -1);
    else if (dir === "down") movePlayer(0, 1);
    else if (dir === "left") movePlayer(-1, 0);
    else if (dir === "right") movePlayer(1, 0);
  });
});

const mobileEraBtn = document.getElementById("mobile-era");
if (mobileEraBtn) {
  mobileEraBtn.addEventListener("click", switchEra);
}

let touchStartX = 0;
let touchStartY = 0;
canvas.addEventListener("touchstart", (e) => {
  const t = e.touches[0];
  touchStartX = t.clientX;
  touchStartY = t.clientY;
}, { passive: true });

canvas.addEventListener("touchend", (e) => {
  const t = e.changedTouches[0];
  const dx = t.clientX - touchStartX;
  const dy = t.clientY - touchStartY;
  if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
  if (Math.abs(dx) > Math.abs(dy)) {
    movePlayer(dx > 0 ? 1 : -1, 0);
  } else {
    movePlayer(0, dy > 0 ? 1 : -1);
  }
}, { passive: true });

document.addEventListener("click", (e) => {
  if (e.target.closest("button")) AudioFX.click();
});

// Mouse controls: left-click to step toward cursor, right-click to switch era
canvas.addEventListener("click", (e) => {
  if (state.levelComplete || state.paused) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const gx = Math.floor(((e.clientX - rect.left) * scaleX) / TILE);
  const gy = Math.floor(((e.clientY - rect.top) * scaleY) / TILE);

  const dx = gx - state.player.x;
  const dy = gy - state.player.y;
  if (dx === 0 && dy === 0) return;

  if (Math.abs(dx) >= Math.abs(dy)) {
    movePlayer(dx > 0 ? 1 : -1, 0);
  } else {
    movePlayer(0, dy > 0 ? 1 : -1);
  }
});

canvas.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  switchEra();
});

loadLevel(0);
requestAnimationFrame(render);
