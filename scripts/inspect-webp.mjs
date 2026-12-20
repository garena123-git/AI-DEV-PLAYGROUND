#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';

function readUInt24LE(buffer, offset) {
  return buffer[offset] | (buffer[offset + 1] << 8) | (buffer[offset + 2] << 16);
}

function parseDimensions(buffer, chunks) {
  const extended = chunks.find((chunk) => chunk.type === 'VP8X');
  if (extended) {
    if (extended.size < 10) throw new Error('Invalid VP8X chunk: expected at least 10 bytes.');
    const offset = extended.dataOffset;
    return {
      width: readUInt24LE(buffer, offset + 4) + 1,
      height: readUInt24LE(buffer, offset + 7) + 1,
    };
  }

  const lossless = chunks.find((chunk) => chunk.type === 'VP8L');
  if (lossless) {
    if (lossless.size < 5) throw new Error('Invalid VP8L chunk: expected at least 5 bytes.');
    const offset = lossless.dataOffset;
    if (buffer[offset] !== 0x2f) throw new Error('Invalid VP8L signature.');
    const b1 = buffer[offset + 1];
    const b2 = buffer[offset + 2];
    const b3 = buffer[offset + 3];
    const b4 = buffer[offset + 4];
    return {
      width: 1 + (((b2 & 0x3f) << 8) | b1),
      height: 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6)),
    };
  }

  const lossy = chunks.find((chunk) => chunk.type === 'VP8 ');
  if (lossy) {
    if (lossy.size < 10) throw new Error('Invalid VP8 chunk: expected at least 10 bytes.');
    const offset = lossy.dataOffset;
    if (buffer[offset + 3] !== 0x9d || buffer[offset + 4] !== 0x01 || buffer[offset + 5] !== 0x2a) {
      throw new Error('Invalid VP8 key-frame start code.');
    }
    return {
      width: buffer.readUInt16LE(offset + 6) & 0x3fff,
      height: buffer.readUInt16LE(offset + 8) & 0x3fff,
    };
  }

  throw new Error('No supported VP8, VP8L, or VP8X image chunk was found.');
}

/** Inspect a WebP container and compute its Git blob SHA-1 and SHA-256. */
export function inspectWebp(input) {
  const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input);
  if (buffer.length < 20) throw new Error('File is too small to be a valid WebP container.');
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error('Invalid WebP signature: expected RIFF....WEBP.');
  }

  const riffEnd = buffer.readUInt32LE(4) + 8;
  if (riffEnd !== buffer.length) {
    throw new Error(`RIFF size mismatch: header declares ${riffEnd} bytes, received ${buffer.length}.`);
  }

  const chunks = [];
  let offset = 12;
  while (offset < riffEnd) {
    if (offset + 8 > riffEnd) throw new Error('Truncated WebP chunk header.');
    const type = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const dataOffset = offset + 8;
    const nextOffset = dataOffset + size + (size % 2);
    if (nextOffset > riffEnd) throw new Error(`Truncated ${type} chunk: declared ${size} bytes.`);
    chunks.push({ type, size, dataOffset });
    offset = nextOffset;
  }
  if (offset !== riffEnd) throw new Error('Invalid WebP chunk alignment.');

  const { width, height } = parseDimensions(buffer, chunks);
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new Error('Invalid WebP dimensions.');
  }

  const gitHeader = Buffer.from(`blob ${buffer.length}\0`, 'ascii');
  const gitBlobSha = createHash('sha1').update(gitHeader).update(buffer).digest('hex');
  const sha256 = createHash('sha256').update(buffer).digest('hex');

  return {
    format: 'WEBP',
    width,
    height,
    byteSize: buffer.length,
    gitBlobSha,
    sha256,
  };
}

async function main() {
  const filePath = process.argv[2];
  if (!filePath || process.argv.length !== 3) {
    throw new Error('Usage: node scripts/inspect-webp.mjs <image.webp>');
  }
  const result = inspectWebp(await readFile(filePath));
  console.log(JSON.stringify({ file: basename(filePath), ...result }, null, 2));
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  main().catch((error) => {
    console.error(`WebP inspection failed: ${error.message}`);
    process.exitCode = 1;
  });
}
