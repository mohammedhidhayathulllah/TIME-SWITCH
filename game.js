const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const eraBadge = document.getElementById("era-badge");

const KEYS = new Set();

const state = {
  era: "present", // "present" | "past"
  score: 0,
  gameOver: false,
  player: { x: 80, y: canvas.height / 2, size: 22, speed: 4.2 },
  orbs: [],
  hazards: [],
  frame: 0,
};

function spawnOrb() {
  state.orbs.push({
    x: canvas.width + 20,
    y: 40 + Math.random() * (canvas.height - 80),
    r: 10,
    speed: 2.5 + Math.random() * 1.5,
    era: Math.random() < 0.5 ? "present" : "past",
  });
}

function spawnHazard() {
  state.hazards.push({
    x: canvas.width + 20,
    y: 40 + Math.random() * (canvas.height - 80),
    size: 24,
    speed: 3 + Math.random() * 2,
    era: Math.random() < 0.5 ? "present" : "past",
  });
}

function switchEra() {
  if (state.gameOver) return;
  state.era = state.era === "present" ? "past" : "present";
  eraBadge.textContent = state.era.toUpperCase();
  eraBadge.className = `badge era-${state.era}`;
}

function resetGame() {
  state.era = "present";
  state.score = 0;
  state.gameOver = false;
  state.player.x = 80;
  state.player.y = canvas.height / 2;
  state.orbs = [];
  state.hazards = [];
  state.frame = 0;
  scoreEl.textContent = "0";
  eraBadge.textContent = "PRESENT";
  eraBadge.className = "badge era-present";
}

window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
    e.preventDefault();
  }
  if (e.code === "Space" && !e.repeat) {
    switchEra();
  }
  if (e.code === "KeyR") {
    resetGame();
  }
  KEYS.add(e.code);
});

window.addEventListener("keyup", (e) => {
  KEYS.delete(e.code);
});

function update() {
  if (state.gameOver) return;

  state.frame += 1;
  if (state.frame % 70 === 0) spawnOrb();
  if (state.frame % 55 === 0) spawnHazard();

  const p = state.player;
  if (KEYS.has("ArrowUp") || KEYS.has("KeyW")) p.y -= p.speed;
  if (KEYS.has("ArrowDown") || KEYS.has("KeyS")) p.y += p.speed;
  if (KEYS.has("ArrowLeft") || KEYS.has("KeyA")) p.x -= p.speed;
  if (KEYS.has("ArrowRight") || KEYS.has("KeyD")) p.x += p.speed;

  p.x = Math.max(p.size, Math.min(canvas.width - p.size, p.x));
  p.y = Math.max(p.size, Math.min(canvas.height - p.size, p.y));

  for (let i = state.orbs.length - 1; i >= 0; i--) {
    const orb = state.orbs[i];
    orb.x -= orb.speed;
    if (orb.x < -30) {
      state.orbs.splice(i, 1);
      continue;
    }
    if (orb.era === state.era) {
      const dx = p.x - orb.x;
      const dy = p.y - orb.y;
      if (Math.hypot(dx, dy) < p.size / 2 + orb.r) {
        state.score += 10;
        scoreEl.textContent = String(state.score);
        state.orbs.splice(i, 1);
      }
    }
  }

  for (let i = state.hazards.length - 1; i >= 0; i--) {
    const h = state.hazards[i];
    h.x -= h.speed;
    if (h.x < -40) {
      state.hazards.splice(i, 1);
      continue;
    }
    if (h.era === state.era) {
      const dx = Math.abs(p.x - h.x);
      const dy = Math.abs(p.y - h.y);
      if (dx < (p.size + h.size) / 2 && dy < (p.size + h.size) / 2) {
        state.gameOver = true;
      }
    }
  }
}

function draw() {
  const isPresent = state.era === "present";
  ctx.fillStyle = isPresent ? "#090d14" : "#141008";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle grid
  ctx.strokeStyle = isPresent ? "rgba(56, 189, 248, 0.08)" : "rgba(245, 158, 11, 0.08)";
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Orbs
  for (const orb of state.orbs) {
    const active = orb.era === state.era;
    ctx.globalAlpha = active ? 1 : 0.2;
    ctx.fillStyle = orb.era === "present" ? "#38bdf8" : "#f59e0b";
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hazards
  for (const h of state.hazards) {
    const active = h.era === state.era;
    ctx.globalAlpha = active ? 1 : 0.2;
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(h.x - h.size / 2, h.y - h.size / 2, h.size, h.size);
  }

  ctx.globalAlpha = 1;

  // Player
  const p = state.player;
  ctx.fillStyle = isPresent ? "#e0f2fe" : "#fef3c7";
  ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);

  if (state.gameOver) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 36px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2 - 12);
    ctx.font = "18px system-ui, sans-serif";
    ctx.fillStyle = "#9ca3af";
    ctx.fillText("Press R to Restart", canvas.width / 2, canvas.height / 2 + 24);
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

loop();
