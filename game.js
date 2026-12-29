const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const levelDisplay = document.getElementById("level-display");
const shardsDisplay = document.getElementById("shards-display");
const movesDisplay = document.getElementById("moves-display");
const eraBadge = document.getElementById("era-badge");
const eraText = document.getElementById("era-text");

const overlay = document.getElementById("overlay");
const overlayKicker = document.getElementById("overlay-kicker");
const overlayTitle = document.getElementById("overlay-title");
const overlayDesc = document.getElementById("overlay-desc");
const btnNext = document.getElementById("btn-next");
const btnRetry = document.getElementById("btn-retry");
const btnEra = document.getElementById("btn-era");
const btnReset = document.getElementById("btn-reset");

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
const LEVELS = [
  {
    name: "First Echo",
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
    map: [
      "####################",
      "#S..P.......A.....*#",
      "#...P.......A......#",
      "#...P..###..A..###.#",
      "#...P..#.#..A..#...#",
      "#......#.#.....#...#",
      "#..#####.#..####...#",
      "#..*.....#.........#",
      "#..PPPPPP#..AAAAA..#",
      "#........#..A...E..#",
      "#........#..A......#",
      "####################",
    ],
  },
  {
    name: "Chronos Core",
    map: [
      "####################",
      "#S..P....*....A...*#",
      "#...P.........A....#",
      "#...PPPP..AAAAA....#",
      "#..................#",
      "#..######..######..#",
      "#..#....P..A....#..#",
      "#..#.*..P..A..E.#..#",
      "#..#....P..A....#..#",
      "#..######..######..#",
      "#..................#",
      "####################",
    ],
  },
];

const state = {
  levelIndex: 0,
  era: "present", // "present" | "past"
  moves: 0,
  player: { x: 1, y: 1 },
  shards: [],
  collectedShards: 0,
  exit: { x: 18, y: 1 },
  grid: [],
  flashAlpha: 0,
  tick: 0,
  levelComplete: false,
};

function loadLevel(index) {
  state.levelIndex = index;
  const level = LEVELS[index];
  state.grid = [];
  state.shards = [];
  state.collectedShards = 0;
  state.moves = 0;
  state.era = "present";
  state.levelComplete = false;
  state.flashAlpha = 0;

  for (let r = 0; r < ROWS; r++) {
    const row = [];
    const line = level.map[r] || "";
    for (let c = 0; c < COLS; c++) {
      const ch = line[c] || "#";
      if (ch === "S") {
        state.player = { x: c, y: r };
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
  updateHUD();
}

function updateHUD() {
  levelDisplay.textContent = `${state.levelIndex + 1} / ${LEVELS.length}`;
  shardsDisplay.textContent = `${state.collectedShards} / ${state.shards.length}`;
  movesDisplay.textContent = String(state.moves);
  eraText.textContent = state.era.toUpperCase();
  eraBadge.className = `era-badge era-${state.era}`;
}

function isBlocked(x, y, era) {
  if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return true;
  const cell = state.grid[y][x];
  if (cell === "#") return true;
  if (cell === "P" && era === "present") return true;
  if (cell === "A" && era === "past") return true;
  return false;
}

function switchEra() {
  if (state.levelComplete) return;
  const nextEra = state.era === "present" ? "past" : "present";
  // Prevent switching if player is standing inside a tile that becomes solid
  if (isBlocked(state.player.x, state.player.y, nextEra)) {
    state.flashAlpha = 0.25;
    return;
  }
  state.era = nextEra;
  state.flashAlpha = 0.35;
  updateHUD();
}

function movePlayer(dx, dy) {
  if (state.levelComplete) return;
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;
  if (isBlocked(nx, ny, state.era)) return;

  state.player.x = nx;
  state.player.y = ny;
  state.moves += 1;

  for (const shard of state.shards) {
    if (!shard.collected && shard.x === nx && shard.y === ny) {
      shard.collected = true;
      state.collectedShards += 1;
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
  const isLast = state.levelIndex === LEVELS.length - 1;
  overlayKicker.textContent = isLast ? "ALL TIMELINES STABILIZED" : "TEMPORAL SYNC COMPLETE";
  overlayTitle.textContent = isLast ? "Victory!" : `Level ${state.levelIndex + 1} Cleared`;
  overlayDesc.textContent = isLast
    ? `You mastered all ${LEVELS.length} temporal puzzles in ${state.moves} moves.`
    : `Completed "${LEVELS[state.levelIndex].name}" in ${state.moves} moves.`;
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
  else if (e.code === "KeyR") loadLevel(state.levelIndex);
});

btnEra.addEventListener("click", switchEra);
btnReset.addEventListener("click", () => loadLevel(state.levelIndex));
btnRetry.addEventListener("click", () => loadLevel(state.levelIndex));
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

function render() {
  state.tick += 0.05;
  const isPresent = state.era === "present";

  // Background
  ctx.fillStyle = isPresent ? "#080f1e" : "#151008";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle grid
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

  // Player
  const plx = state.player.x * TILE + TILE / 2;
  const ply = state.player.y * TILE + TILE / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(plx, ply, 12, 0, Math.PI * 2);
  ctx.fillStyle = isPresent ? "#38bdf8" : "#f59e0b";
  ctx.shadowColor = isPresent ? "#38bdf8" : "#f59e0b";
  ctx.shadowBlur = 16;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  ctx.restore();

  // Era switch flash
  if (state.flashAlpha > 0.01) {
    ctx.fillStyle = isPresent
      ? `rgba(56, 189, 248, ${state.flashAlpha})`
      : `rgba(245, 158, 11, ${state.flashAlpha})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    state.flashAlpha *= 0.86;
  }

  requestAnimationFrame(render);
}

loadLevel(0);
requestAnimationFrame(render);
