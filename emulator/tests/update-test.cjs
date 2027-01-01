// A visitor has opened an older version, then the site is updated, then the visitor reloads.
// Like GitHub Pages, the server lets the browser keep every file for 10 minutes.
//   node emulator/tests/update-test.cjs
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
let old = true;
/** The older version has another design and other code, and so another version number. */
function read(url) {
  const file = path.join(ROOT, url.endsWith('/') ? `${url}index.html` : url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) return null;
  const body = fs.readFileSync(file);
  if (!old) return body;
  if (url === '/css/style.css') return 'body { color: red; }';
  if (url === '/js/main.js') return "import { prepareWebsite } from './offline.js?v=00000000'; prepareWebsite();";
  return /\.(js|html)$/.test(file) ? String(body).replace(/\?v=[0-9a-f]{8}/g, '?v=00000000') : body;
}
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0].replace('/gym-glasses/emulator', '');
  const body = read(url);
  if (body === null) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(url.endsWith('/') ? 'x.html' : url)] || 'application/octet-stream', 'cache-control': 'max-age=600' });
  res.end(body);
});

(async () => {
  await new Promise((r) => { server.listen(0, r); });
  const browser = await chromium.launch();
  let failed = 0;
  for (const serviceWorkers of ['block', 'allow']) {
    old = true;
    const page = await (await browser.newContext({ serviceWorkers })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`http://localhost:${server.address().port}/gym-glasses/emulator/`);
    await page.waitForTimeout(2000);
    const before = await page.evaluate(() => getComputedStyle(document.body).color);
    old = false;
    await page.reload();
    await page.waitForSelector('html[data-ready]', { state: 'attached', timeout: 10000 }).catch(() => errors.push('the page did not start'));
    const after = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
    const good = before === 'rgb(255, 0, 0)' && after.includes('Hanken') && !errors.length;
    if (!good) failed += 1;
    console.log(`${good ? 'ok   ' : 'FAIL '} the new design and code after an update (service worker: ${serviceWorkers}) ${good ? '' : `${before}, ${after}, ${errors.join(' | ')}`}`);
  }
  await browser.close();
  server.close();
  process.exit(failed ? 1 : 0);
})();
