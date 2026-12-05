import test from 'node:test';
import assert from 'node:assert/strict';
import { clamp, blinkEnvelope, stateLabel, getLayerFilename } from '../src/blink-core.js';

test('clamp bounds values', () => {
  assert.equal(clamp(-1), 0);
  assert.equal(clamp(2), 1);
  assert.equal(clamp(0.4), 0.4);
});

test('blink envelope closes, holds, then reopens', () => {
  assert.equal(blinkEnvelope(0), 1);
  assert.equal(blinkEnvelope(0.45), 0);
  assert.equal(blinkEnvelope(0.52), 0);
  assert.equal(blinkEnvelope(1), 1);
});

test('state label uses open, half, and closed thresholds', () => {
  assert.equal(stateLabel(1), 'OPEN');
  assert.equal(stateLabel(0.5), 'HALF');
  assert.equal(stateLabel(0), 'CLOSED');
});

test('layer filenames match See-through ZIP naming', () => {
  assert.equal(getLayerFilename(1), 'image.webp');
  assert.equal(getLayerFilename(24), 'image-24.webp');
});
