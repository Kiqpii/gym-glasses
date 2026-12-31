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
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webm': 'video/webm', '.mp4': 'video/mp4', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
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
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return {
    errors,
    version: browser.version(),
    goto: (url) => page.goto(url),
    run: (code) => page.evaluate(`(async () => { ${code} })()`),
    click: (selector) => page.click(selector, { timeout: 10000 }),
    async picture() {
      const before = errors.length;
      const picture = await page.screenshot();
      // In WebKit, Playwright adds a style for this, which the page rightly refuses.
      errors.splice(before, Infinity, ...errors.slice(before).filter((e) => !e.startsWith('Refused to apply a stylesheet')));
      return picture;
    },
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
    // The first start of its Safari is slow, and often runs into a time limit.
    for (let i = 0; i < 5; i += 1) { try { sim('openurl', phone.udid, 'http://localhost:8399/gym-glasses/emulator/licences.html'); break; } catch { await wait(20000); } }
    await wait(30000);
    device = { 'safari:deviceUDID': phone.udid };
  }
  const driver = spawn('safaridriver', ['-p', '4567'], { stdio: 'inherit' });
  const call = async (method, where, body) => {
    const response = await fetch(`http://localhost:4567${where}`, { method, body: body && JSON.stringify(body), headers: { 'content-type': 'application/json' } });
    const { value } = await response.json();
    if (value?.error) throw new Error(`${value.error}: ${value.message}`);
    return value;
  };
  for (let i = 0; i < 60; i += 1) { await wait(1000); if (await fetch('http://localhost:4567/status').catch(() => null)) break; }
  const wanted = name === 'iphone' ? { browserName: 'safari', platformName: 'iOS', 'safari:useSimulator': true, ...device } : { browserName: 'safari' };
  const start = (tries) => call('POST', '/session', { capabilities: { alwaysMatch: wanted } }).catch(async (error) => {
    if (tries <= 1) throw error;
    console.log(`      trying again: ${error.message.slice(0, 80)}`);
    await wait(30000);
    return start(tries - 1);
  });
  const { sessionId, capabilities } = await start(name === 'iphone' ? 5 : 1);
  const at = `/session/${sessionId}`;
  if (name === 'safari') await call('POST', `${at}/window/rect`, { width: 1366, height: 900 });
  await call('POST', `${at}/timeouts`, { script: 60000 });
  const run = (script) => call('POST', `${at}/execute/sync`, { script: `return (async () => { ${script} })()`, args: [] });
  /** A finger: the simulator ignores the clicks of a mouse, and can miss by the height of a bar. So measure, and correct. */
  const off = [0, 0];
  async function tap(selector) {
    for (let i = 0; i < 4; i += 1) {
      const [x, y, hit] = await run(`const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return [0, 0, 'missing'];
        e.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise((r) => setTimeout(r, 400));
        const r = e.getBoundingClientRect(); const x = Math.round(r.x + r.width / 2); const y = Math.round(r.y + r.height / 2); const top = document.elementFromPoint(x, y);
        window.felt = null; window.clicked = false; document.addEventListener('touchstart', (t) => { window.felt = [t.touches[0].clientX, t.touches[0].clientY]; }, { once: true, capture: true });
        e.addEventListener('click', () => { window.clicked = true; }, { once: true, capture: true });
        return [x, y, e.disabled ? 'disabled' : e === top || e.contains(top) ? 'yes' : 'covered by ' + (top?.id || top?.tagName)];`);
      if (hit !== 'yes') throw new Error(`cannot tap ${selector}: ${hit}`);
      const finger = (type, more = {}) => ({ type, button: 0, ...more });
      await call('POST', `${at}/actions`, { actions: [{ type: 'pointer', id: 'finger', parameters: { pointerType: 'touch' }, actions: [
        finger('pointerMove', { x: x + off[0], y: y + off[1], duration: 0, origin: 'viewport' }), finger('pointerDown'), finger('pointerUp'),
      ] }] });
      await wait(700);
      const [felt, clicked] = await run('return [window.felt, window.clicked]');
      if (clicked) return;
      console.log(`      tapped ${selector} at ${x},${y} plus ${off}; felt at ${felt}`);
      if (felt) { off[0] += Math.round(x - felt[0]); off[1] += Math.round(y - felt[1]); }
    }
    throw new Error(`${selector} did not feel the taps`);
  }
  return {
    errors: [],
    version: capabilities.browserVersion,
    async raw(how) {
      const [x, y] = await run("const r = document.getElementById('start-demo').getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]");
      if (how === 'mouse') { const found = await call('POST', `${at}/element`, { using: 'css selector', value: '#start-demo' }); await call('POST', `${at}/element/${Object.values(found)[0]}/click`, {}); return; }
      await call('POST', `${at}/actions`, { actions: [{ type: 'pointer', id: 'f', parameters: { pointerType: 'touch' }, actions: [{ type: 'pointerMove', x, y, duration: 0, origin: 'viewport' }, { type: 'pointerDown', button: 0 }, ...(how === 'held' ? [{ type: 'pause', duration: 60 }] : []), { type: 'pointerUp', button: 0 }] }] });
    },
    goto: (url) => call('POST', `${at}/url`, { url }),
    run: (code) => call('POST', `${at}/execute/sync`, { script: `return (async () => { ${code} })()`, args: [] }),
    async click(selector) {
      if (name === 'iphone') { await tap(selector); return; }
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
    throw new Error(`never saw "${wanted}". Last: "${last}". ${drawing}, window ${await b.run("return document.querySelector('dialog[open]')?.id ?? 'none'")}. Notice: "${await text('notice')}". App: "${await text('app-state')}"`);
  };
  const app = async (id) => { await b.click('#browse'); await b.click(`[data-app="${id}"]`); };
  /** Opens a clip as if it were the user's own file. */
  const own = async (clip) => {
    await b.run(`const type = document.createElement('video').canPlayType('video/webm; codecs="vp9, opus"') ? 'webm' : 'mp4';
      const r = await fetch('test-videos/clips/${clip}.' + type); const d = new DataTransfer();
      d.items.add(new File([await r.blob()], 'own.' + type, { type: 'video/' + type }));
      const f = document.getElementById('file'); f.files = d.files; f.dispatchEvent(new Event('change')); return true;`);
    await until(source, 'file');
  };
  let failed = 0;
  const step = async (what, act) => {
    try { const more = await act(); console.log(`ok    ${what}${typeof more === 'string' ? `: ${more}` : ''}`); } catch (e) {
      failed += 1;
      console.log(`FAIL  ${what}\n      ${e.message.split('\n').slice(0, 5).join('\n      ')}`);
    }
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `${name}-${what.replace(/\W+/g, '-')}.png`), await b.picture()); }
  };

  if (name === 'iphone') {
    const log = `window.ev = []; const t0 = performance.now(); for (const k of ['touchstart','touchmove','touchend','touchcancel','pointerdown','pointerup','pointercancel','mousedown','click','contextmenu','selectstart','scroll']) document.addEventListener(k, (e) => window.ev.push(k + ' ' + Math.round(performance.now() - t0) + ' ' + (e.target.id || e.target.nodeName)), true); return 1;`;
    for (const page of ['control', 'emulator']) for (const how of ['tap', 'mouse', 'held']) {
      await b.goto('http://localhost:8399/gym-glasses/emulator/' + (page === 'control' ? 'licences.html' : '')); await wait(5000);
      if (page === 'control') await b.run("document.body.innerHTML = '<div style=\\"height:300px\\"></div><button id=\\"start-demo\\" style=\\"font-size:30px\\">Press</button>'; return 1;");
      await b.run(log); let e = ''; try { await b.raw(how); } catch (x) { e = x.message.slice(0, 100); }
      await wait(6000); console.log('ok    DIAG ' + page + ' ' + how + ' ' + e + ' ' + JSON.stringify(await b.run('return window.ev')));
    }
    process.exit(1);
  }
  await step('the page opens', async () => {
    await b.goto('http://localhost:8399/gym-glasses/emulator/');
    await wait(3000); // the first visit can load twice
    await until(() => b.run("return document.documentElement.dataset.ready ?? ''"), 'yes', 30);
    await until(() => b.run("return document.fonts.check('16px Hanken') && document.getElementById('poster').naturalWidth > 1000"), 'true');
  });
  await step('a demo with speech', async () => { await b.click('#start-demo'); await until(source, 'demo', 30); return until(screen, 'Step 1 of', 30); });
  // Most virtual Macs at GitHub have broken graphics: there not even a red square can be
  // drawn. The page then says so, and the steps that need camera pictures prove nothing.
  const broken = await b.run("return !document.getElementById('graphics').hidden");
  const needsGraphics = (what, act) => (broken ? console.log(`SKIP  ${what}: the graphics of this computer do not work`) : step(what, act));
  await needsGraphics('object recognition', async () => { await app('object-labels'); return until(screen, 'laptop', 60); });
  await needsGraphics('a demo with pretend AI', async () => { await app('cooking-assistant'); return until(screen, 'soup', 30); });
  await step('own video, app and button', async () => {
    await own('gym-sets-a'); await app('hello'); await until(screen, 'Presses: 0');
    await b.click('[data-press=single]'); return until(screen, 'Presses: 1');
  });
  await step('a jump starts the app again', async () => {
    await b.run("const s = document.getElementById('seek'); s.value = 500; s.dispatchEvent(new Event('input')); return true;");
    await until(screen, 'Presses: 0'); await until(() => b.run("return document.getElementById('video').currentTime > 5"), 'true');
  });
  await needsGraphics('recording', async () => {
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
