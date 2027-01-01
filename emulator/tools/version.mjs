// Browsers keep files for some minutes. After an update, a visitor could get the
// new page with the old design or code. So every design and code file is asked
// for with ?v=<version>, made from the contents of all of them.
// Run this after changing anything in css, js or api:   node emulator/tools/version.mjs
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const STAMP = /\?v=[0-9a-f]{8}(?=['"])/g;
// sw.js keeps its name: a browser would take another name for another worker.
const IN_CODE = /(['"])(\.{1,2}\/(?!sw\.js)[^'"?\s]*\.js)\1/g;
const IN_PAGE = /((?:href|src)=")((?:css|js)\/[^"?]+\.(?:css|js))"/g;

const inside = (folder, end) => readdirSync(join(ROOT, folder), { recursive: true }).filter((f) => f.endsWith(end)).map((f) => join(ROOT, folder, f));

/** Every file as it should be: [path, contents]. */
export function stamped() {
  const code = [...inside('js', '.js'), ...inside('api', '.js'), ...inside('css', '.css')].sort().map((file) => [file, readFileSync(file, 'utf8').replace(STAMP, '')]);
  const hash = createHash('sha256');
  for (const [file, text] of code) hash.update(file.slice(ROOT.length).replaceAll('\\', '/')).update(text);
  const v = `?v=${hash.digest('hex').slice(0, 8)}`;
  const pages = readdirSync(ROOT).filter((f) => f.endsWith('.html')).map((f) => [join(ROOT, f), readFileSync(join(ROOT, f), 'utf8').replace(STAMP, '')]);
  return [
    ...code.map(([file, text]) => [file, text.replace(IN_CODE, `$1$2${v}$1`)]),
    ...pages.map(([file, text]) => [file, text.replace(IN_PAGE, `$1$2${v}"`)]),
  ];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [file, text] of stamped()) if (readFileSync(file, 'utf8') !== text) writeFileSync(file, text);
}
