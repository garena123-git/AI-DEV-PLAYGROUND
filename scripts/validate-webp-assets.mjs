#!/usr/bin/env node
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { inspectWebp } from './inspect-webp.mjs';

// Upload experiments intentionally preserve malformed/truncated fixtures for
// regression testing. They are not production assets and must stay out of CI.
const EXCLUDED_DIRECTORY_NAMES = new Set(['chatgpt-upload-tests']);

async function findWebpFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.isDirectory() && EXCLUDED_DIRECTORY_NAMES.has(entry.name)) continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await findWebpFiles(fullPath));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.webp')) files.push(fullPath);
  }
  return files.sort();
}

export async function validateWebpAssets(root = 'assets') {
  const files = await findWebpFiles(root);
  const results = [];
  for (const file of files) {
    try {
      const info = inspectWebp(await readFile(file));
      results.push({ file, ...info });
    } catch (error) {
      throw new Error(`${file}: ${error.message}`, { cause: error });
    }
  }
  return results;
}

async function main() {
  const root = process.argv[2] ?? 'assets';
  if (process.argv.length > 3) throw new Error('Usage: node scripts/validate-webp-assets.mjs [directory]');
  const results = await validateWebpAssets(root);
  for (const item of results) {
    console.log(`OK ${item.file} — ${item.width}×${item.height}, ${item.byteSize} bytes, Git blob ${item.gitBlobSha}`);
  }
  if (results.length === 0) {
    console.log(`No production WebP assets found under ${root}; upload-test fixtures were skipped.`);
  } else {
    console.log(`Validated ${results.length} production WebP asset(s).`);
  }
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  main().catch((error) => {
    console.error(`WebP asset validation failed: ${error.message}`);
    process.exitCode = 1;
  });
}
