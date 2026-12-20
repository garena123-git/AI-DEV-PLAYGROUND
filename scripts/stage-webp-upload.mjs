#!/usr/bin/env node
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { inspectWebp } from './inspect-webp.mjs';

export const DEFAULT_CHUNK_SIZE = 12_000;

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function validateDestination(destinationPath) {
  if (typeof destinationPath !== 'string' || destinationPath.trim() === '') {
    throw new Error('Destination path is required.');
  }
  if (path.isAbsolute(destinationPath) || destinationPath.split(/[\\/]/).includes('..')) {
    throw new Error('Destination path must be a safe repository-relative path.');
  }
  if (path.posix.normalize(destinationPath.replaceAll('\\\\', '/')) !== destinationPath.replaceAll('\\\\', '/')) {
    throw new Error('Destination path must be normalized.');
  }
  if (!destinationPath.toLowerCase().endsWith('.webp')) {
    throw new Error('Destination path must end in .webp.');
  }
}

/** Create a verifiable Base64 chunk bundle without performing any network writes. */
export function createUploadBundle(input, destinationPath, chunkSize = DEFAULT_CHUNK_SIZE) {
  validateDestination(destinationPath);
  if (!Number.isInteger(chunkSize) || chunkSize < 4) throw new Error('Chunk size must be an integer of at least 4 characters.');

  const bytes = Buffer.isBuffer(input) ? input : Buffer.from(input);
  const inspected = inspectWebp(bytes);
  const base64 = bytes.toString('base64');
  const chunks = [];
  for (let offset = 0, index = 1; offset < base64.length; offset += chunkSize, index += 1) {
    const content = base64.slice(offset, offset + chunkSize);
    chunks.push({
      name: `part-${String(index).padStart(4, '0')}.txt`,
      index,
      content,
      length: content.length,
      sha256: sha256(content),
    });
  }

  const manifest = {
    schemaVersion: 1,
    destinationPath,
    byteSize: inspected.byteSize,
    width: inspected.width,
    height: inspected.height,
    sha256: inspected.sha256,
    gitBlobSha: inspected.gitBlobSha,
    base64Characters: base64.length,
    chunkSize,
    chunkCount: chunks.length,
    chunks: chunks.map(({ name, index, length, sha256: hash }) => ({ name, index, length, sha256: hash })),
  };
  return { manifest, chunks };
}

async function main() {
  const [, , sourcePath, destinationPath, stagingPath] = process.argv;
  if (!sourcePath || !destinationPath || process.argv.length > 5) {
    throw new Error('Usage: node scripts/stage-webp-upload.mjs <source.webp> <repo-destination.webp> [staging-directory]');
  }

  const source = path.resolve(sourcePath);
  const baseName = path.basename(source, path.extname(source));
  const outputDirectory = path.resolve(stagingPath ?? path.join('.upload-staging', baseName));
  const bundle = createUploadBundle(await readFile(source), destinationPath);

  await mkdir(outputDirectory, { recursive: true });
  for (const chunk of bundle.chunks) {
    await writeFile(path.join(outputDirectory, chunk.name), chunk.content, 'utf8');
  }
  await writeFile(path.join(outputDirectory, 'manifest.json'), `${JSON.stringify(bundle.manifest, null, 2)}\n`, 'utf8');

  console.log(`Staged ${bundle.chunks.length} Base64 chunk(s) in ${outputDirectory}`);
  console.log(`Destination: ${destinationPath}`);
  console.log(`Image: ${bundle.manifest.width}×${bundle.manifest.height}, ${bundle.manifest.byteSize} bytes`);
  console.log(`Git blob SHA: ${bundle.manifest.gitBlobSha}`);
  console.log('Only transfer the listed part-*.txt files and verify each against manifest.json.');
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  main().catch((error) => {
    console.error(`WebP upload staging failed: ${error.message}`);
    process.exitCode = 1;
  });
}
