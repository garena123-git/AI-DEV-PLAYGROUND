import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { validateWebpAssets } from '../scripts/validate-webp-assets.mjs';
import { createUploadBundle } from '../scripts/stage-webp-upload.mjs';
import { inspectWebp } from '../scripts/inspect-webp.mjs';

function makeChunk(type, data) {
  const size = Buffer.alloc(4);
  size.writeUInt32LE(data.length);
  const header = Buffer.from(type, 'ascii');
  const padding = data.length % 2 ? Buffer.from([0]) : Buffer.alloc(0);
  return Buffer.concat([header, size, data, padding]);
}

function makeWebp(chunks) {
  const body = Buffer.concat([Buffer.from('WEBP', 'ascii'), ...chunks]);
  const riff = Buffer.alloc(8);
  riff.write('RIFF', 0, 'ascii');
  riff.writeUInt32LE(body.length, 4);
  return Buffer.concat([riff, body]);
}

function makeVp8x(width, height) {
  const data = Buffer.alloc(10);
  const w = width - 1;
  const h = height - 1;
  data[4] = w & 0xff;
  data[5] = (w >> 8) & 0xff;
  data[6] = (w >> 16) & 0xff;
  data[7] = h & 0xff;
  data[8] = (h >> 8) & 0xff;
  data[9] = (h >> 16) & 0xff;
  return makeChunk('VP8X', data);
}

function makeVp8l(width, height) {
  const data = Buffer.alloc(5);
  const w = width - 1;
  const h = height - 1;
  data[0] = 0x2f;
  data[1] = w & 0xff;
  data[2] = ((w >> 8) & 0x3f) | ((h & 0x03) << 6);
  data[3] = (h >> 2) & 0xff;
  data[4] = (h >> 10) & 0x0f;
  return makeChunk('VP8L', data);
}

function makeVp8(width, height) {
  const data = Buffer.alloc(10);
  data[3] = 0x9d;
  data[4] = 0x01;
  data[5] = 0x2a;
  data.writeUInt16LE(width & 0x3fff, 6);
  data.writeUInt16LE(height & 0x3fff, 8);
  return makeChunk('VP8 ', data);
}

test('reads dimensions from an extended VP8X container', () => {
  const file = makeWebp([makeVp8x(2048, 1536), makeChunk('VP8 ', Buffer.alloc(10))]);
  const result = inspectWebp(file);
  assert.equal(result.width, 2048);
  assert.equal(result.height, 1536);
  assert.equal(result.format, 'WEBP');
});

test('reads dimensions from a lossless VP8L container', () => {
  const result = inspectWebp(makeWebp([makeVp8l(1001, 501)]));
  assert.equal(result.width, 1001);
  assert.equal(result.height, 501);
});

test('reads dimensions from a lossy VP8 container', () => {
  const result = inspectWebp(makeWebp([makeVp8(640, 480)]));
  assert.equal(result.width, 640);
  assert.equal(result.height, 480);
});

test('computes the Git blob SHA from the exact file bytes', () => {
  const file = makeWebp([makeVp8x(32, 24)]);
  const expected = createHash('sha1')
    .update(Buffer.from(`blob ${file.length}\0`, 'ascii'))
    .update(file)
    .digest('hex');
  assert.equal(inspectWebp(file).gitBlobSha, expected);
});

test('rejects a non-WebP file', () => {
  assert.throws(() => inspectWebp(Buffer.from('not an image')), /too small|Invalid WebP signature/);
});

test('rejects a mismatched RIFF size', () => {
  const file = makeWebp([makeVp8x(12, 12)]);
  file[4] = file[4] - 1;
  assert.throws(() => inspectWebp(file), /RIFF size mismatch/);
});

test('rejects a chunk that extends beyond the RIFF boundary', () => {
  const file = makeWebp([makeChunk('VP8X', Buffer.alloc(10))]);
  file.writeUInt32LE(1000, 16);
  assert.throws(() => inspectWebp(file), /Truncated VP8X chunk/);
});


test('skips the dedicated upload-test fixture directory during asset validation', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'webp-assets-'));
  try {
    const fixtures = path.join(root, 'chatgpt-upload-tests', 'ten-batch');
    await mkdir(fixtures, { recursive: true });
    await writeFile(path.join(fixtures, 'intentionally-malformed.webp'), Buffer.from('not a valid webp'));
    assert.deepEqual(await validateWebpAssets(root), []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('stages ordered Base64 chunks with per-chunk hashes and a source manifest', () => {
  const bytes = makeWebp([makeVp8x(320, 240)]);
  const bundle = createUploadBundle(bytes, 'assets/stills/example.webp', 16);
  assert.ok(bundle.chunks.length > 1);
  assert.equal(bundle.chunks[0].name, 'part-0001.txt');
  assert.equal(bundle.chunks.at(-1).name, `part-${String(bundle.chunks.length).padStart(4, '0')}.txt`);
  assert.equal(Buffer.from(bundle.chunks.map((chunk) => chunk.content).join(''), 'base64').compare(bytes), 0);
  assert.equal(bundle.manifest.gitBlobSha, inspectWebp(bytes).gitBlobSha);
  assert.ok(bundle.chunks.every((chunk) => chunk.length === chunk.content.length && /^[a-f0-9]{64}$/.test(chunk.sha256)));
});

test('rejects unsafe or non-WebP destination paths when staging', () => {
  const bytes = makeWebp([makeVp8x(1, 1)]);
  assert.throws(() => createUploadBundle(bytes, '../outside.webp'), /normalized repository-relative/);
  assert.throws(() => createUploadBundle(bytes, 'assets\\\\image.webp'), /normalized repository-relative/);
  assert.throws(() => createUploadBundle(bytes, 'assets/image.png'), /end in .webp/);
});
