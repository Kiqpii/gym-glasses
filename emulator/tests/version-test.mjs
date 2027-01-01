import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stamped } from '../tools/version.mjs';

test('the version in the files is up to date (if not: node emulator/tools/version.mjs)', () => {
  const files = stamped();
  for (const [file, text] of files) assert.equal(readFileSync(file, 'utf8') === text, true, file);
  const [, page] = files.find(([file]) => file.endsWith('index.html'));
  assert.match(page, /css\/style\.css\?v=\w{8}"/); assert.match(page, /js\/main\.js\?v=\w{8}"/);
});
