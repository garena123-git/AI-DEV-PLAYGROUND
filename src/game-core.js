export const GAME_DURATION_SECONDS = 30;

export function createGameState(duration = GAME_DURATION_SECONDS) {
  return {
    score: 0,
    timeLeft: duration,
    status: "ready",
    target: null
  };
}

export function spawnTarget(width, height, radius = 26, random = Math.random) {
  const safeWidth = Math.max(0, width);
  const safeHeight = Math.max(0, height);
  const xRange = Math.max(0, safeWidth - radius * 2);
  const yRange = Math.max(0, safeHeight - radius * 2);

  return {
    x: radius + random() * xRange,
    y: radius + random() * yRange,
    radius
  };
}

export function hitTest(point, target) {
  if (!point || !target) return false;
  const dx = point.x - target.x;
  const dy = point.y - target.y;
  return dx * dx + dy * dy <= target.radius * target.radius;
}

export function registerHit(state, point) {
  if (state.status !== "playing" || !hitTest(point, state.target)) {
    return { ...state, hit: false };
  }

  return {
    ...state,
    score: state.score + 1,
    hit: true
  };
}

export function tick(state, seconds = 1) {
  if (state.status !== "playing") return { ...state };
  const timeLeft = Math.max(0, state.timeLeft - Math.max(0, seconds));
  return {
    ...state,
    timeLeft,
    status: timeLeft === 0 ? "finished" : "playing"
  };
}
