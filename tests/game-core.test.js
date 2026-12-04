import test from "node:test";
import assert from "node:assert/strict";
import {
  createGameState,
  spawnTarget,
  hitTest,
  registerHit,
  tick
} from "../src/game-core.js";

test("creates a ready game state", () => {
  assert.deepEqual(createGameState(), {
    score: 0, timeLeft: 30, status: "ready", target: null
  });
});

test("spawns a target within the available bounds", () => {
  const target = spawnTarget(300, 200, 20, () => 0.5);
  assert.equal(target.x, 150);
  assert.equal(target.y, 100);
  assert.equal(target.radius, 20);
});

test("hit test accepts points inside and rejects points outside", () => {
  const target = { x: 10, y: 10, radius: 5 };
  assert.equal(hitTest({ x: 13, y: 10 }, target), true);
  assert.equal(hitTest({ x: 16, y: 10 }, target), false);
});

test("only a valid hit while playing increments score", () => {
  const state = {
    score: 2, timeLeft: 10, status: "playing",
    target: { x: 10, y: 10, radius: 5 }
  };
  assert.equal(registerHit(state, { x: 10, y: 10 }).score, 3);
  assert.equal(registerHit({ ...state, status: "ready" }, { x: 10, y: 10 }).score, 2);
  assert.equal(registerHit(state, { x: 100, y: 100 }).score, 2);
});

test("timer finishes at zero and never becomes negative", () => {
  const state = { ...createGameState(), status: "playing", timeLeft: 1 };
  const finished = tick(state, 3);
  assert.equal(finished.timeLeft, 0);
  assert.equal(finished.status, "finished");
});

test("timer does not advance before the game starts", () => {
  const state = createGameState();
  assert.equal(tick(state, 5).timeLeft, 30);
});
