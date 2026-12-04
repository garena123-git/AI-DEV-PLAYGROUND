import {
  GAME_DURATION_SECONDS,
  createGameState,
  spawnTarget,
  registerHit,
  tick
} from "./game-core.js";

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const scoreEl = document.querySelector("#score");
const timerEl = document.querySelector("#timer");
const statusEl = document.querySelector("#status");
const startButton = document.querySelector("#start");
const overlay = document.querySelector("#overlay");
const overlayTitle = document.querySelector("#overlay-title");
const overlayMessage = document.querySelector("#overlay-message");
const resultEl = document.querySelector("#result");
const bestEl = document.querySelector("#best-score");

let state = createGameState();
let lastFrame = 0;
let elapsed = 0;
let animationId = 0;
let effects = [];
let bestScore = readBestScore();

function readBestScore() {
  try {
    return Number(localStorage.getItem("signal-garden-best") || 0);
  } catch {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    localStorage.setItem("signal-garden-best", String(score));
  } catch {
    // Private browsing or storage restrictions should not interrupt play.
  }
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}

function dimensions() {
  const rect = canvas.getBoundingClientRect();
  return { width: rect.width, height: rect.height };
}

function placeTarget() {
  const { width, height } = dimensions();
  state.target = spawnTarget(width, height, 25);
}

function addHitEffects(point) {
  effects.push({
    x: point.x,
    y: point.y,
    createdAt: performance.now(),
    duration: 260,
    label: "+1"
  });
}

function drawEffects(now) {
  effects = effects.filter(effect => now - effect.createdAt < effect.duration);

  for (const effect of effects) {
    const progress = Math.min(1, (now - effect.createdAt) / effect.duration);
    const eased = 1 - (1 - progress) ** 3;
    const alpha = 1 - progress;
    const radius = 12 + eased * 30;

    ctx.beginPath();
    ctx.arc(effect.x, effect.y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(99, 230, 200, ${alpha})`;
    ctx.lineWidth = 3 - progress * 1.5;
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#baffed";
    ctx.font = "700 16px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(effect.label, effect.x, effect.y - 20 - progress * 28);
    ctx.restore();
  }
}

function draw() {
  const { width, height } = dimensions();
  const now = performance.now();
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#101923";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(120, 220, 210, .10)";
  ctx.lineWidth = 1;
  for (let x = 20; x < width; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
  }
  for (let y = 20; y < height; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
  }

  if (state.status === "playing" && state.target) {
    const { x, y, radius } = state.target;
    ctx.beginPath();
    ctx.arc(x, y, radius + 7, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(69, 220, 190, .13)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#63e6c8";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#d8fff4";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#10231f";
    ctx.fill();
  }

  drawEffects(now);
}

function updateHud() {
  scoreEl.textContent = String(state.score);
  timerEl.textContent = String(Math.ceil(state.timeLeft));
  statusEl.textContent =
    state.status === "ready" ? "準備完了" :
    state.status === "playing" ? "ターゲットをタップ" : "終了！";
  overlay.hidden = state.status === "playing";
  startButton.textContent = state.status === "finished" ? "もう一度プレイ" : "ゲーム開始";

  if (state.status === "ready") {
    overlayTitle.textContent = "Ready?";
    overlayMessage.textContent = "シグナルを見つけて、タップ。";
    resultEl.hidden = true;
  } else if (state.status === "finished") {
    overlayTitle.textContent = "Signal secured.";
    overlayMessage.textContent = "今回のスコア";
    resultEl.hidden = false;
    resultEl.innerHTML = `<strong>${state.score}</strong><span>BEST ${bestScore}</span>`;
  }
}

function finishGame() {
  if (state.score > bestScore) {
    bestScore = state.score;
    saveBestScore(bestScore);
  }
  updateHud();
  draw();
}

function frame(now) {
  if (state.status !== "playing") return;
  if (!lastFrame) lastFrame = now;
  const delta = Math.min((now - lastFrame) / 1000, 0.1);
  lastFrame = now;
  elapsed += delta;

  if (elapsed >= 0.1) {
    state = tick(state, elapsed);
    elapsed = 0;
  }

  if (state.status === "finished") {
    finishGame();
    return;
  }

  draw();
  updateHud();
  animationId = requestAnimationFrame(frame);
}

function animateScore() {
  scoreEl.classList.remove("score-pop");
  void scoreEl.offsetWidth;
  scoreEl.classList.add("score-pop");
}

function startGame() {
  cancelAnimationFrame(animationId);
  state = { ...createGameState(GAME_DURATION_SECONDS), status: "playing" };
  effects = [];
  lastFrame = 0;
  elapsed = 0;
  placeTarget();
  updateHud();
  draw();
  animationId = requestAnimationFrame(frame);
}

function onPointerDown(event) {
  if (state.status !== "playing") return;
  const rect = canvas.getBoundingClientRect();
  const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  const next = registerHit(state, point);
  if (!next.hit) return;

  state = next;
  addHitEffects(point);
  animateScore();
  placeTarget();
  updateHud();
  draw();
}

startButton.addEventListener("click", startGame);
canvas.addEventListener("pointerdown", onPointerDown);
window.addEventListener("resize", resizeCanvas);
resizeCanvas();
updateHud();
