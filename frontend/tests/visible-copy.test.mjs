import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

async function getSourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);
      return entry.isDirectory() ? getSourceFiles(entryPath) : [entryPath];
    }),
  );

  return nested.flat();
}

test('frontend source contains no demo wording', async () => {
  const sourceFiles = await getSourceFiles(fileURLToPath(new URL('../src/', import.meta.url)));
  const matches = [];

  for (const file of sourceFiles) {
    const content = await readFile(file, 'utf8');
    if (/เดโม|demo mode|\bdemo\b/i.test(content)) matches.push(path.basename(file));
  }

  assert.deepEqual(matches, []);
});
