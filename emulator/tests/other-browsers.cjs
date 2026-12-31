// The most important things, in browsers that browser-test.cjs does not cover.
//   node emulator/tests/other-browsers.cjs <chromium|firefox|webkit|safari|iphone> [screenshot folder]
// "safari" is the real Safari of a Mac, and "iphone" the one in Apple's iPhone
// simulator, both driven by safaridriver. The others need Playwright. The speech step downloads the small model (101 MB) from Hugging Face.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

const [name, SHOTS] = process.argv.slice(2);
const ROOT = path.join(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webm': 'video/webm', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

const server = http.createServer((req, res) => {
  const url = decodeURI(req.url.split('?')[0]).replace(/^\/gym-glasses/, '');
  const file = path.join(ROOT, url.endsWith('/') ? `${url}index.html` : url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

// Both kinds of browser offer: goto(url), run(code), click(selector), picture(), close()
async function withPlaywright() {
  const browser = await require('playwright')[name].launch();
  const page = await browser.newPage({ viewport: { width: 1366, height: 800 } });
  const errors = [];
  await page.addInitScript(() => document.addEventListener('securitypolicyviolation', (e) => console.error(`Refused: ${e.violatedDirective} ${e.blockedURI} ${e.sourceFile}:${e.lineNumber} ${e.sample} ${e.target?.outerHTML?.slice(0, 200)}`)));
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return {
    errors,
    version: browser.version(),
    goto: (url) => page.goto(url),
    run: (code) => page.evaluate(`(async () => { ${code} })()`),
    click: (selector) => page.click(selector, { timeout: 10000 }),
    picture: () => page.screenshot({ caret: 'initial' }), // hiding it would add a style, which the page forbids
    close: () => browser.close(),
  };
}

async function withSafari() {
  let device = {};
  if (name === 'iphone') {
    // The simulator needs minutes to start, longer than safaridriver waits.
    const sim = (...args) => execFileSync('xcrun', ['simctl', ...args], { encoding: 'utf8', timeout: 600000 });
    const { devices } = JSON.parse(sim('list', 'devices', 'available', '--json'));
    const phone = Object.entries(devices).filter(([os]) => os.includes('iOS')).flatMap(([os, all]) => all.map((d) => ({ os, ...d }))).filter((d) => d.name.startsWith('iPhone')).at(-1);
    console.log(phone.name, phone.os);
    sim('bootstatus', phone.udid, '-b');
    sim('openurl', phone.udid, 'http://localhost:8399/gym-glasses/emulator/licences.html');
    await wait(20000);
    device = { 'safari:deviceUDID': phone.udid };
  }
  const driver = spawn('safaridriver', ['-p', '4567'], { stdio: 'inherit' });
  const call = async (method, where, body) => {
    const response = await fetch(`http://localhost:4567${where}`, { method, body: body && JSON.stringify(body), headers: { 'content-type': 'application/json' } });
    const { value } = await response.json();
    if (value?.error) throw new Error(`${value.error}: ${value.message}`);
    return value;
  };
  await wait(2000);
  const { sessionId, capabilities } = await call('POST', '/session', { capabilities: { alwaysMatch: name === 'iphone'
    ? { browserName: 'safari', platformName: 'iOS', 'safari:useSimulator': true, ...device }
    : { browserName: 'safari' } } });
  const at = `/session/${sessionId}`;
  if (name === 'safari') await call('POST', `${at}/window/rect`, { width: 1366, height: 900 });
  await call('POST', `${at}/timeouts`, { script: 60000 });
  return {
    errors: [],
    version: capabilities.browserVersion,
    goto: (url) => call('POST', `${at}/url`, { url }),
    run: (code) => call('POST', `${at}/execute/sync`, { script: `return (async () => { ${code} })()`, args: [] }),
    async click(selector) {
      const found = await call('POST', `${at}/element`, { using: 'css selector', value: selector });
      await call('POST', `${at}/element/${Object.values(found)[0]}/click`, {});
    },
    picture: async () => Buffer.from(await call('GET', `${at}/screenshot`), 'base64'),
    async close() { await call('DELETE', at); driver.kill(); },
  };
}

(async () => {
  await new Promise((r) => { server.listen(8399, r); });
  const b = await (['safari', 'iphone'].includes(name) ? withSafari() : withPlaywright());
  console.log(`${name} ${b.version}`);
  const text = (id) => b.run(`return document.getElementById('${id}').textContent.trim()`);
  const screen = () => b.run("return document.getElementById('display').getAttribute('aria-label')");
  const source = () => b.run("return document.documentElement.dataset.video ?? ''");
  const until = async (get, wanted, seconds = 15) => {
    const end = Date.now() + seconds * 1000;
    let last;
    while (Date.now() < end) { last = String(await get()); if (last.includes(wanted)) return last; await wait(150); }
    const drawing = await b.run(`let n = 0; const v = document.getElementById('video'); const end = performance.now() + 1000;
      requestAnimationFrame(function f() { n += 1; requestAnimationFrame(f); }); await new Promise((r) => setTimeout(r, 1000));
      return n + ' drawings a second, page ' + document.visibilityState + ', focus ' + document.hasFocus() + ', video ' + v.readyState + ' ' + v.videoWidth + ' ' + v.currentTime;`);
    throw new Error(`never saw "${wanted}". Last: "${last}". ${drawing}. Notice: "${await text('notice')}". App: "${await text('app-state')}"`);
  };
  const app = async (id) => { await b.click('#browse'); await b.click(`[data-app="${id}"]`); };
  /** Opens a clip as if it were the user's own file. */
  const own = async (clip) => {
    await b.run(`const r = await fetch('test-videos/clips/${clip}.webm'); const d = new DataTransfer();
      d.items.add(new File([await r.blob()], 'own.webm', { type: 'video/webm' }));
      const f = document.getElementById('file'); f.files = d.files; f.dispatchEvent(new Event('change')); return true;`);
    await until(source, 'file');
  };
  let failed = 0;
  const step = async (what, act) => {
    try { const more = await act(); console.log(`ok    ${what}${typeof more === 'string' ? `: ${more}` : ''}`); } catch (e) {
      failed += 1;
      console.log(`FAIL  ${what}\n      ${e.message.split('\n').slice(0, 5).join('\n      ')}`);
    }
    const refused = b.errors.filter((e) => e.startsWith('Refused')).length;
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `${name}-${what.replace(/\W+/g, '-')}.png`), await b.picture()); }
    if (b.errors.filter((e) => e.startsWith('Refused')).length > refused) console.log('      (a style was refused while taking the picture)');
  };

  await step('the page opens', async () => {
    await b.goto('http://localhost:8399/gym-glasses/emulator/');
    await wait(3000); // the first visit can load twice
    await until(() => b.run("return document.documentElement.dataset.ready ?? ''"), 'yes', 30);
    await until(() => b.run("return document.fonts.check('16px Hanken') && document.getElementById('poster').naturalWidth > 1000"), 'true');
  });
  await step('a demo with speech', async () => { await b.click('#start-demo'); await until(source, 'demo', 30); return until(screen, 'Step 1 of', 30); });
  await step('camera parts of the browser', () => b.run(`const v = document.getElementById('video'); const out = {};
    const sum = (x) => x.getImageData(0, 0, 64, 48).data.reduce((a, n) => a + n, 0);
    const c = document.createElement('canvas'); c.width = 64; c.height = 48; const x = c.getContext('2d');
    x.drawImage(v, 0, 0, 64, 48); out.canvas = sum(x);
    try { const o = new OffscreenCanvas(64, 48); const y = o.getContext('2d'); y.drawImage(v, 0, 0, 64, 48); out.offscreen = sum(y); const m = o.transferToImageBitmap(); out.transfer = m === null ? 'null' : m.width; } catch (e) { out.offscreen = String(e); }
    try { out.bitmap = (await createImageBitmap(v)).width; } catch (e) { out.bitmap = String(e); }
    try { const w = await createImageBitmap(await createImageBitmap(c)); out.copy = w.width; } catch (e) { out.copy = String(e); }
    let n = 0; const end = performance.now() + 1500; const f = () => { n += 1; if (performance.now() < end) v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f);
    const s = c.captureStream(30); const r = new MediaRecorder(s); let size = 0; r.ondataavailable = (e) => { size += e.data.size; }; r.start(300); let k = 0; const draw = setInterval(() => { x.fillStyle = k++ % 2 ? 'red' : 'blue'; x.fillRect(0, 0, 64, 48); }, 30);
    await new Promise((d) => setTimeout(d, 1500)); r.stop(); clearInterval(draw); await new Promise((d) => setTimeout(d, 500));
    out.frames = n; out.recorded = size; out.playback = v.getVideoPlaybackQuality?.().totalVideoFrames; out.time = v.currentTime; return JSON.stringify(out);`));
  await step('object recognition', async () => { await app('object-labels'); return until(screen, 'laptop', 60); });
  await step('a demo with pretend AI', async () => { await app('cooking-assistant'); return until(screen, 'soup', 30); });
  await step('own video, app and button', async () => {
    await own('gym-sets-a'); await app('hello'); await until(screen, 'Presses: 0');
    await b.click('[data-press=single]'); return until(screen, 'Presses: 1');
  });
  await step('a jump starts the app again', async () => {
    await b.run("const s = document.getElementById('seek'); s.value = 500; s.dispatchEvent(new Event('input')); return true;");
    await until(screen, 'Presses: 0'); await until(() => b.run("return document.getElementById('video').currentTime > 5"), 'true');
  });
  await step('recording', async () => {
    await b.click('#record'); await wait(4000); await b.click('#record');
    await until(() => b.run("return !document.getElementById('download').hidden"), 'true');
    return b.run(`const a = document.getElementById('download'); const v = document.createElement('video'); v.muted = true; v.src = a.href;
      const played = await new Promise((r) => { v.onloadeddata = () => r(v.videoWidth + ' wide'); v.onerror = () => r('does not play'); setTimeout(() => r('no picture'), 8000); });
      if (!/^[1-9].*wide$/.test(played)) throw new Error('recording ' + played); return a.download.split('.').pop() + ', ' + played;`);
  });
  await step('speech recognition with the small model', async () => {
    await own('told-me-a'); await app('told-me'); await b.click('#speech-quick');
    await until(() => text('speech-state'), 'sentences', 420);
    await until(screen, 'Step 1 of', 60);
    return b.run("return [...document.querySelectorAll('#transcript .said')].map((s) => s.textContent).join(' ')");
  });
  await step('settings, help and dark parts open', async () => {
    for (const id of ['open-settings', 'open-help']) {
      await b.click(`#${id}`); await until(() => b.run("return document.querySelectorAll('dialog[open]').length"), '1');
      await b.run("document.querySelector('dialog[open]').close(); return true;");
    }
  });
  await step('no errors in the log', async () => {
    const log = await b.run("return [...document.querySelectorAll('#log .error')].map((e) => e.textContent)");
    const all = [...log, ...b.errors.filter((e) => !/^INFO:/.test(e))];
    if (all.length) throw new Error([...new Set(all)].join('\n'));
  });
  await b.close();
  server.close();
  console.log(failed ? `\n${failed} FAILED` : '\nAll passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
