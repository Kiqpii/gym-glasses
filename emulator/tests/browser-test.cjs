// Tests the emulator in a real browser. Needs Node.js, Playwright and ffmpeg.
//   node emulator/tests/browser-test.cjs [screenshot folder] [photo video] [--only=name,name]
// Names are the groups below or app folders (tests in app-tests.cjs).
// The AI is replaced by a fake one here: no key is used and nothing is paid.
const { chromium } = require('playwright');
const { execFile, execFileSync } = require('child_process');
const assert = require('assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { promisify } = require('util');
const APP_TESTS = require('./app-tests.cjs');

const ROOT = path.join(__dirname, '../..');
const args = process.argv.slice(2);
const [SHOTS, PHOTOS] = args.filter((a) => !a.startsWith('--'));
const ONLY = args.find((a) => a.startsWith('--only='))?.slice(7).split(',');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'emulator-test-'));
const VIDEO = path.join(TMP, 'test.webm');
const KEY = 'sk-ant-test-SECRET-123';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webm': 'video/webm', '.wasm': 'application/wasm' };

// Extra apps that exist only during the test.
const TEST_APPS = {
  'test-crash': 'export default (g) => {\n  g.log("before");\n  g.button.onSingle(() => { null.boom; });\n}',
  'test-loop': 'export default (g) => { g.button.onSingle(() => { for (;;) g.log("x"); }); }',
  'test-syntax': 'export default (g) => { this is not code }',
  'test-api': `export default async (g) => {
    const n = await g.storage.get('starts', 0) + 1;
    await g.storage.set('starts', n);
    g.log('starts', n, 'fetch', typeof fetch);
    const p = await g.camera.capture();
    g.log('picture', p.width, p.height, p.time.toFixed(1), p.pixels().data.length, (await p.toJpeg()).type);
    g.button.onSingle(async () => { const a = await g.microphone.record(1); g.log('heard', a.samples.length, a.sampleRate, a.loudness > 0.02); });
    g.button.onDouble(async () => { await g.speaker.speak('Hi there'); g.log('spoken'); });
    g.button.onLong(async () => {
      g.log('first', await g.ai.ask(p, 'What?'));
      try { await g.ai.ask(p, 'Again?'); } catch (e) { g.log('second', e.message); }
    });
    g.timers.after(3000, async () => { try { await g.ai.ask(p, 'Unasked'); } catch (e) { g.log('unasked', e.message); } });
  }`,
};

// Stands in for the 546 MB speech model: it always hears these sentences.
const HEARD = [[0.5, 1.5, 'First sentence, this is the start of it.'], [2, 3, 'Second maybe sentence.'], [4, 5, 'Third sentence.'], [6, 7, 'Fourth sentence.']];
const FAKE_SPEECH = `
  const sentences = ${JSON.stringify(HEARD)}.map(([start, end, text]) => ({ start, end, text, words: text.split(' ').map((w, i) => ({ text: w, start: start + i * 0.2, end: start + i * 0.2 + 0.2, sure: w === 'maybe' ? 0.3 : 0.99, unsure: w === 'maybe' })) }));
  const tell = (type, data = {}) => self.postMessage({ type, ...data });
  let samples = 0;
  self.onmessage = ({ data }) => {
    if (data.type === 'load') { tell('download', { loaded: 5e6, total: 10e6 }); setTimeout(() => tell('loaded', { device: 'wasm', threads: 1 }), 300); }
    if (data.type === 'transcribe') { tell('progress', { part: 0.4 }); setTimeout(() => tell('done', { sentences: structuredClone(sentences) }), 1200); }
    if (data.type === 'live') samples = 0;
    if (data.type === 'sound') {
      const before = Math.floor(samples / 32000); samples += data.samples.length; const now = Math.floor(samples / 32000);
      if (now > before) setTimeout(() => tell('text', { sentences: [{ start: now * 2 - 1, end: now * 2, text: 'Live ' + now + '.', words: [{ text: 'Live', sure: 1 }, { text: now + '.', sure: 1 }] }], end: now * 2 }), 700);
    }
  };
  tell('ready');`;

const missing = [];
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0].replace(/^\/gym-glasses/, '');
  const testApp = /\/apps\/(test-[a-z]+)\/(.+)$/.exec(url);
  let body;
  if (url.endsWith('/apps/index.json')) {
    body = JSON.stringify([...JSON.parse(fs.readFileSync(path.join(ROOT, url))), ...Object.keys(TEST_APPS)]);
  } else if (testApp) {
    body = testApp[2] === 'app.js' ? TEST_APPS[testApp[1]] : JSON.stringify({ name: testApp[1], description: 'test', ai: testApp[1] === 'test-api' });
  } else if (url.endsWith('/speech/worker.js')) {
    body = FAKE_SPEECH;
  } else {
    const file = path.join(ROOT, url.endsWith('/') ? `${url}index.html` : url);
    if (req.url.startsWith('/gym-glasses/') && fs.existsSync(file)) body = fs.readFileSync(file);
  }
  if (body === undefined) { missing.push(req.url); res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(url)] || 'text/html' });
  res.end(body);
});

const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const failures = [];

async function open(browser, name, { tools = true, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width: 1360, height: 860 }, ...options, acceptDownloads: true, permissions: ['camera', 'microphone'] });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  await page.goto(`http://localhost:${server.address().port}/gym-glasses/emulator/`);
  await page.waitForSelector('html[data-ready]', { state: 'attached' }); // the first visit can load twice
  if (tools) await page.click('#tools'); // stays on after a reload
  const openOptions = () => page.evaluate(() => { document.getElementById('speech-options').open = true; });
  await openOptions();
  const t = {
    page,
    problems,
    log: () => page.innerText('#log'),
    screen: () => page.getAttribute('#display', 'aria-label'),
    state: () => page.innerText('#app-state'),
    app: async (id) => { await page.click('#browse'); await page.click(`[data-app="${id}"]`); },
    openOptions,
    press: (kind) => page.click(`[data-press=${kind}]`),
    load: async (file = VIDEO) => { await page.setInputFiles('#file', file); await page.waitForSelector('html[data-video=file]', { state: 'attached' }); },
    say: async (text) => { await page.click('#tab-speech'); await page.fill('#heard', text); await page.click('#say'); },
    spoken: () => page.innerText('#spoken'),
    until: async (get, text, ms = 8000) => {
      const end = Date.now() + ms;
      let last;
      while (Date.now() < end) { last = await get(); if (last.includes(text)) return last; await wait(50); }
      throw new Error(`never saw "${text}". Last: ${last}`);
    },
    shot: async (file) => { if (SHOTS) await (file.startsWith('app-') ? page.locator('#view') : page).screenshot({ path: path.join(SHOTS, `${file}.png`) }); },
    check: async (what, run) => {
      try { await run(); console.log(`ok    ${name}: ${what}`); } catch (e) {
        failures.push(what);
        console.log(`FAIL  ${name}: ${what}\n      ${e.message.split('\n').slice(0, 4).join('\n      ')}`);
      }
    },
  };
  return t;
}
const currentTime = (page) => page.evaluate(() => document.getElementById('video').currentTime);

// Makes a small video from ffmpeg filters, for tests that need a certain picture or sound.
const made = new Map();
function video(picture, sound = 'anullsrc=d=8') {
  const key = `${picture} ${sound}`;
  if (!made.has(key)) {
    const file = path.join(TMP, `made-${made.size}.webm`);
    made.set(key, promisify(execFile)('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', picture, '-f', 'lavfi', '-i', sound, '-shortest', '-c:v', 'libvpx', '-b:v', '1M', '-deadline', 'realtime', '-cpu-used', '8', '-c:a', 'libvorbis', file]).then(() => file));
  }
  return made.get(key);
}

/** A fake AI. Returns the list of questions it got; set list.answers to choose replies. */
async function fakeAi(page) {
  const questions = [];
  questions.answers = [];
  await page.route('https://api.anthropic.com/**', (route) => {
    if (route.request().method() === 'POST') questions.push(route.request().postDataJSON());
    return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, contentType: 'application/json', body: JSON.stringify({ content: [{ type: 'text', text: questions.answers[questions.length - 1] ?? 'Yes' }], usage: {} }) });
  });
  await page.click('#open-settings'); await page.fill('#key', KEY); await page.click('#save-settings');
  return questions;
}

const groups = {
  async tools(t) {
    const { page, check } = t;
    const paste = async (code) => {
      if (!(await page.locator('#code').isVisible())) await page.click('#paste summary');
      await page.fill('#code', code); await page.click('#run-code');
    };
    await check('apps are in groups, favourites first', async () => {
      await page.click('#browse');
      const groupsShown = await page.locator('#gallery-list section').evaluateAll((all) => all.map((g) => [g.querySelector('h3').textContent, g.querySelectorAll('[data-app]').length]));
      await page.keyboard.press('Escape');
      assert.deepEqual(groupsShown[0], ['Favourites', 5]);
      assert.equal(new Set(groupsShown.map(([label]) => label)).size, groupsShown.length);
    });
    await check('tabs work by mouse and keyboard, one at a time', async () => {
      const open = () => page.locator('[role=tabpanel]:visible').evaluateAll((all) => all.map((p) => p.id).join());
      assert.equal(await open(), 'speech-panel');
      await page.click('#tab-tests'); assert.equal(await open(), 'tests');
      await page.keyboard.press('ArrowRight'); assert.equal(await open(), 'script');
      await page.keyboard.press('ArrowRight'); assert.equal(await open(), 'speech-panel');
      await page.keyboard.press('End'); assert.equal(await open(), 'script');
      await page.keyboard.press('Home'); assert.equal(await open(), 'speech-panel');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'tab-speech');
    });
    await check('each app that solves a complaint shows it, with a source', async () => {
      for (const id of Object.keys(APP_TESTS)) {
        if (id === 'glasses-gym') continue; // the owner's own idea
        await t.app(id);
        assert((await page.innerText('#app-complaint')).length > 10, id);
        assert((await page.getAttribute('#app-source', 'href')).startsWith('https://'), id);
      }
    });
    await check('Haiku is the default model', async () => {
      await page.click('#open-settings'); assert.equal(await page.inputValue('#model'), 'claude-haiku-5-5'); await page.keyboard.press('Escape');
    });
    await t.load();
    await check('pasted code runs, is protected, and is remembered', async () => {
      await paste(`export default async (g) => {
        g.display.text('Pasted!', 60, 100); g.display.show();
        g.log('fetch', typeof fetch);
        try { await import('data:text/javascript,export default 1'); g.log('import worked'); } catch { g.log('import blocked'); }
        g.button.onSingle(() => { null.boom; });
      }`);
      await t.until(t.screen, 'Pasted!'); await t.until(t.log, 'fetch undefined'); await t.until(t.log, 'import blocked');
      await t.press('single'); await t.until(t.state, 'pasted code, line 5');
      await page.reload(); await t.until(t.screen, 'Pasted!');
      t.problems.splice(0, Infinity, ...t.problems.filter((p) => !p.includes('Content Security Policy'))); // the blocked import
    });
    await check('pasted code that loops is stopped', async () => {
      await paste('export default () => { for (;;); }'); await t.until(t.state, 'froze', 12000);
    });
    await check('a new video starts without the sound of the one before', async () => {
      const [loud, silent] = [await video('color=0x2b3540:s=320x240:r=10:d=9', 'sine=f=300:d=9'), await video('color=0x2b3540:s=320x240:r=10:d=9')];
      await paste(`export default (g) => { let n = 0; g.microphone.onAudio(({ loudness }) => { n += 1; if (loudness > 0) g.log('LOUD', n, loudness); if (n === 10) g.log('ten pieces'); }); }`);
      const heard = [];
      for (let i = 0; i < 12; i += 1) {
        await t.load(loud); await t.until(t.log, 'LOUD'); await wait(300);
        await t.load(silent); await page.click('#clear-log').catch(() => {}); await t.until(t.log, 'ten pieces');
        heard.push(...(await t.log()).split('\n').filter((line) => line.includes('LOUD')));
      }
      assert.deepEqual(heard, []);
    });
    await check('typed speech reaches the app, line by line', async () => {
      await paste(`export default (g) => { const all = []; g.speech.onText((x) => { all.push(x); g.display.clear(); g.display.text(all.join('/'), 0, 100); g.display.show(); });
        g.button.onSingle(() => { all.push('P'); g.display.clear(); g.display.text(all.join('/'), 0, 100); g.display.show(); }); g.log('ready'); }`);
      await t.until(t.log, 'ready'); await t.load(); await t.until(t.state, 'Running'); await wait(400);
      await t.say('One 1\n\nTwo'); await t.until(t.screen, 'Display: One 1/Two');
      await page.fill('#heard', ''); await page.type('#heard', '123'); // digits typed here are not presses
      assert(!(await t.screen()).includes('P')); await page.fill('#heard', '');
    });
    await check('presses are recorded and replayed at their time', async () => {
      await page.click('#tab-script');
      await page.click('#restart'); await t.until(t.state, 'Running');
      await page.click('#record-presses'); await wait(900); await t.press('single'); await wait(500); await t.say('Hi'); await wait(300); await page.click('#tab-script');
      await page.click('#record-presses');
      const saved = await page.evaluate(() => JSON.parse(localStorage['glasses-emulator:presses']));
      assert.deepEqual(saved.map((e) => e.kind), ['single', 'speech']);
      await page.click('#replay-presses');
      assert((await page.innerText('#replay-what')).includes('1 button press and 1 spoken line'));
      assert((await page.innerText('#replay-ai')).includes('questions: 0'));
      await t.shot('11-replay'); await page.click('#start-replay');
      await t.until(() => page.innerText('#script-info'), 'Replaying');
      await t.until(t.screen, 'Display: P', 8000);
      const late = await currentTime(page) - saved[0].time;
      assert(late > -0.05 && late < 0.6, `replayed ${late} s late`);
      await t.until(t.screen, 'P/Hi'); await t.until(t.log, 'Replay finished');
    });
    await check('a replay shows possible AI questions, and a cancel does nothing', async () => {
      await t.app('cooking-assistant'); await t.until(t.screen, 'Press for'); await page.click('#tab-script');
      await page.click('#replay-presses');
      assert((await page.innerText('#replay-ai')).includes('up to 1'));
      await page.click('#replay button[value=cancel]'); assert.equal(await page.innerText('#replay-presses'), 'Replay presses');
    });
    await check('moving the video stops a replay', async () => {
      await page.evaluate(() => { localStorage['glasses-emulator:presses'] = '[{"time":9,"kind":"single"}]'; });
      await page.reload(); await t.app('hello'); await t.load(); await t.until(t.state, 'Running'); await page.click('#tab-script');
      await page.click('#replay-presses'); await page.click('#start-replay'); await t.until(() => page.innerText('#script-info'), 'Replaying');
      await wait(900); await page.fill('#seek', '500'); await t.until(t.log, 'Replay stopped: the video was moved');
    });
    await check('realistic Halo', async () => {
      await page.check('#realistic');
      assert((await page.innerText('#halo-note')).includes('estimate')); assert(await page.isDisabled('#cam-size'));
      await paste(`export default (g) => { g.display.text('Pixel text', 128, 60, { size: 24, align: 'center' }); g.display.textBox('Smaller text that wraps', 36, 100, 184, 90, { size: 24 }); g.display.show();
        const times = []; g.camera.onFrame((p) => { times.push(Date.now()); if (times.length === 3) g.log('gap', times[2] - times[1], p.width, p.height); }); }`);
      const line = await t.until(t.log, 'gap', 9000);
      const [, gap, size] = /gap (\d+) (\d+ \d+)/.exec(line);
      assert(gap > 850 && gap < 1300, gap); assert.equal(size, '640 480');
      const greys = await page.evaluate(() => { const { data } = document.getElementById('display').getContext('2d').getImageData(40, 60, 170, 24); return data.filter((v, i) => i % 4 === 0 && v > 0 && v < 255).length; });
      assert.equal(greys, 0); // hard pixel edges
      await t.shot('12-realistic'); await page.uncheck('#realistic'); assert(!(await page.isDisabled('#cam-size')));
    });
  },

  async player(t) {
    const { page, check } = t;
    await check('starts without a video', async () => { await t.until(t.screen, 'Squat'); await t.app('hello'); await t.until(t.screen, 'Hello!'); await t.shot('1-empty'); });
    await check('loads and plays', async () => {
      await t.load(); await wait(700);
      assert(await currentTime(page) > 0.2);
      assert.equal(await page.innerText('#play'), 'Pause');
    });
    await check('camera gets 640x480, then full quality', async () => {
      const size = () => page.evaluate(() => { const c = document.getElementById('camera'); return `${c.width}x${c.height}`; });
      await t.until(size, '640x480');
      await page.selectOption('#cam-size', 'full');
      await t.until(size, '640x360');
      await page.selectOption('#cam-size', '640x480');
    });
    await check('buttons and keys reach the app', async () => {
      await t.press('single'); await page.keyboard.press('1');
      await t.until(t.screen, 'Presses: 2'); await t.shot('2-hello');
      await t.press('double'); await t.until(t.screen, 'Presses: 0');
    });
    await check('pause', async () => {
      await page.click('#play'); const a = await currentTime(page); await wait(300);
      assert.equal(await currentTime(page), a);
    });
    await check('seeking resets the app once', async () => {
      await t.press('single'); await t.until(t.screen, 'Presses: 1');
      await page.click('#clear-log');
      for (const v of ['200', '400', '600']) await page.fill('#seek', v);
      await t.until(t.log, 'video moved'); await wait(500);
      assert.equal((await t.log()).split('video moved').length, 2);
      assert(Math.abs(await currentTime(page) - 7.2) < 0.3);
      assert((await t.screen()).includes('Presses: 0'));
    });
    await check('restart goes to the start and resets', async () => {
      await page.click('#restart'); await t.until(t.log, 'video moved'); await wait(400);
      assert(await currentTime(page) < 2);
    });
    await check('display moves, resizes, stays inside, is remembered', async () => {
      const box = () => page.locator('#overlay').boundingBox();
      await page.locator('#stage').scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollTo(0, 0));
      const a = await box();
      await page.mouse.move(a.x + 40, a.y + 40); await page.mouse.down(); await page.mouse.move(a.x - 60, a.y + 60, { steps: 4 }); await page.mouse.up();
      const b = await box(); assert(Math.abs(b.x - a.x + 100) < 3 && Math.abs(b.y - a.y - 20) < 3, JSON.stringify([a, b]));
      await page.mouse.move(b.x + b.width - 6, b.y + b.height - 6); await page.mouse.down(); await page.mouse.move(b.x + b.width + 54, b.y + b.height - 6, { steps: 4 }); await page.mouse.up();
      const c = await box(); assert(Math.abs(c.width - b.width - 60) < 4);
      await page.mouse.move(c.x + 40, c.y + 40); await page.mouse.down(); await page.mouse.move(5, 5, { steps: 4 }); await page.mouse.up();
      const d = await box(); const s = await page.locator('#stage').boundingBox();
      assert(Math.abs(d.x - s.x) < 1 && Math.abs(d.y - s.y) < 1);
      assert((await page.evaluate(() => localStorage['glasses-emulator:prefs'])).includes('"x":0,'));
    });
    await check('a file that is no video gives a clear message', async () => {
      await page.setInputFiles('#file', { name: 'x.mp4', mimeType: 'video/mp4', buffer: Buffer.from('no') });
      await t.until(() => page.innerText('#notice'), 'cannot play “x.mp4”');
      await t.load(); await wait(300);
      assert(await page.isHidden('#notice'));
    });
    await check('webcam', async () => {
      await page.click('#webcam'); await t.until(() => page.innerText('#time'), 'Live');
      await page.waitForSelector('#seek:disabled'); await t.until(t.state, 'Running');
      await page.click('#record'); await wait(800); await page.click('#record');
      await page.waitForSelector('#download:not([hidden])');
    });
    await check('my microphone', async () => {
      await page.selectOption('#mic-source', 'mic'); await t.app('test-api'); await t.until(t.log, 'picture');
      await t.press('single'); await t.until(t.log, 'heard 16000 16000');
      assert(await page.isHidden('#notice'));
    });
  },

  async crashes(t) {
    const { page, check } = t;
    await t.load();
    await check('a crash is reported with its line, emulator goes on', async () => {
      await t.app('test-crash'); await t.until(t.log, 'before'); await t.press('single');
      await t.until(t.state, 'line 3'); await t.shot('3-crash');
      const a = await currentTime(page); await wait(300); assert(await currentTime(page) > a);
      await page.click('#restart-app'); await t.until(t.state, 'Running');
    });
    await check('an endless loop is stopped', async () => {
      await t.app('test-loop'); await wait(300); await t.press('single');
      await t.until(t.state, 'froze', 12000);
      assert((await t.log()).includes('Too many log messages'));
    });
    await check('broken code is reported', async () => { await t.app('test-syntax'); await t.until(t.state, 'SyntaxError'); });
    await check('another app works afterwards', async () => { await t.app('hello'); await t.until(t.screen, 'Hello!'); });
    await check('recording has the right size, length, sound and overlay', async () => {
      await page.click('#restart'); await wait(500);
      await page.click('#record'); await wait(3000); await t.shot('4-recording'); await page.click('#record');
      const [download] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
      const file = path.join(TMP, download.suggestedFilename()); await download.saveAs(file);
      const probe = execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-show_entries', 'stream=codec_type,width,height,nb_read_frames', '-of', 'csv=p=0', file]).toString();
      console.log(`      ${path.basename(file)}: ${probe.trim().replace(/\n/g, ' / ')}`);
      assert(probe.includes('1280,720') && probe.includes('audio'));
      assert(Number(/1280,720,(\d+)/.exec(probe)[1]) > 30);
      if (SHOTS) execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', '2', '-i', file, '-frames:v', '1', path.join(SHOTS, '5-recorded-frame.png')]);
      await t.load(file); await wait(500); // it can be loaded again
      assert(/ \/ 0:0[23]/.test(await page.innerText('#time')));
    });
  },

  async api(t) {
    const { page, check } = t;
    const requests = [];
    let reply = { status: 200, body: { stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: 'Turn down the heat, the onions are browning.' }], usage: { input_tokens: 1000, output_tokens: 100 } } };
    await page.route('https://api.anthropic.com/**', (route) => {
      if (route.request().method() === 'POST') requests.push(route.request());
      return route.fulfill({ status: reply.status, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, contentType: 'application/json', body: JSON.stringify(reply.body) });
    });
    await t.load();
    await check('without a key the app explains what to do', async () => {
      await t.app('cooking-assistant'); await t.until(t.screen, 'Press for cooking help'); await t.press('single');
      await t.until(t.screen, 'No API key yet'); assert.equal(requests.length, 0);
    });
    await check('the key can be saved', async () => {
      await page.click('#open-settings'); await t.shot('6-settings'); await page.fill('#key', KEY); await page.click('#save-settings');
    });
    await check('one press sends one picture and shows the answer', async () => {
      await wait(1500); assert.equal(requests.length, 0);
      await t.press('single'); await t.until(t.screen, 'Turn down the heat'); await t.shot('7-cooking');
      assert.equal(requests.length, 1);
      const body = requests[0].postDataJSON();
      assert(Buffer.from(body.messages[0].content[0].source.data, 'base64').subarray(0, 2).equals(Buffer.from([0xff, 0xd8])));
      assert.equal(requests[0].headers()['x-api-key'], KEY);
      assert.equal(await page.innerText('#usage'), 'AI questions: 1');
    });
    await check('double press speaks', async () => { await t.press('double'); await t.until(() => page.innerText('#spoken'), 'Turn down'); });
    await check('the key never shows in the log, even if the server repeats it', async () => {
      reply = { status: 400, body: { error: { message: `bad ${KEY}` } } };
      await t.press('single'); await t.until(t.log, 'refused the request (400). bad [key]');
      assert(!(await page.content()).includes(KEY));
      reply = { status: 401, body: {} };
      await t.press('single'); await t.until(t.screen, 'did not accept your API key');
    });
    await check('storage, camera, microphone, speaker, and AI only after a press', async () => {
      reply = { status: 200, body: { content: [{ type: 'text', text: 'Yes' }], usage: {} } };
      const before = requests.length;
      await t.app('test-api'); await t.until(t.log, 'starts 1 fetch undefined');
      await t.until(t.log, 'picture 640 480'); await t.until(t.log, 'image/jpeg');
      await t.until(t.log, 'unasked The AI can only be asked once');
      assert.equal(requests.length, before);
      await t.press('long'); await t.until(t.log, 'first Yes'); await t.until(t.log, 'second The AI can only');
      assert.equal(requests.length, before + 1);
      await t.press('double'); await t.until(t.log, 'spoken');
      await t.press('single'); await t.until(t.log, 'heard 16000 16000 true');
      await page.click('#restart-app'); await t.until(t.log, 'starts 2');
    });
    await check('delay makes the camera late', async () => {
      await page.selectOption('#cam-delay', '1000'); await page.click('#clear-log'); await page.click('#restart-app');
      // Where was the video 0.85 seconds ago? The picture must be at least that old, also if the video stutters.
      await page.evaluate(() => { const v = document.getElementById('video'); window.places = []; (function note() { window.places.push([performance.now(), v.currentTime]); requestAnimationFrame(note); })(); });
      await page.click('#restart'); await wait(300); await page.click('#clear-log'); await page.click('#restart-app');
      const line = await t.until(t.log, 'picture 640');
      const past = await page.evaluate(() => window.places.findLast(([at]) => at < performance.now() - 850)?.[1]);
      const taken = Number(/picture 640 480 ([\d.]+)/.exec(line)[1]); // rounded to 0.1
      assert(past >= taken - 0.06, `taken at ${taken}, but 0.85 seconds ago the video was at ${past}`);
    });
  },

  async detection(t) {
    const { page, check } = t;
    await t.app('object-labels'); await t.load(PHOTOS || VIDEO);
    await check('the model runs', async () => {
      if (!PHOTOS) { await t.until(t.screen, 'Nothing', 40000).catch(async () => assert(!(await t.screen()).includes('ready'))); return; }
      await t.until(t.screen, 'cup', 40000); await t.shot('8-labels');
      await t.press('single'); await wait(700); await t.shot('9-boxes');
    });
    if (PHOTOS) await check('after a jump it sees the new scene', async () => {
      await page.click('#play'); await page.fill('#seek', '800'); await t.until(t.screen, 'cat', 15000); await t.shot('10-cat');
    });
    await check('fits a narrow window, in every tab and with a wide font', async () => {
      for (const width of [420, 360]) {
        await page.setViewportSize({ width, height: 800 });
        await page.evaluate(() => { document.body.style.fontFamily = 'DejaVu Sans, Verdana'; });
        for (const tab of ['speech', 'tests', 'script']) {
          await page.click(`#tab-${tab}`); await wait(100);
          const wide = await page.evaluate(() => document.documentElement.scrollWidth);
          assert(wide <= width, `${tab}: ${wide} in ${width}`);
        }
      }
    });
  },
  speech: async (t) => {
    const { page } = t;
    const state = () => page.innerText('#speech-state');
    const heard = async () => (await t.log()).split('\n').filter((l) => l.includes('Heard: ')).map((l) => l.split('Heard: ')[1].split(' ')[0]).join(' ');
    const seek = (s) => page.evaluate((x) => { document.querySelector('video').currentTime = x; }, s);
    await t.app('turn-lines');
    await t.load();
    await t.check('says how big the model is, and loads nothing by itself', async () => {
      await t.until(state, '546 MB');
      await wait(500);
      assert((await state()).includes('Not transcribed yet'));
    });
    await t.check('cancel stops it, and the video can go on', async () => {
      await page.click('#speech-go');
      await t.until(state, 'Listening to the video');
      await page.click('#speech-cancel');
      await t.until(state, 'Not transcribed yet');
      await wait(1500);
      assert(await page.locator('#transcript').isHidden());
    });
    await t.check('transcribes first, then plays from the start', async () => {
      await page.click('#speech-go');
      await t.until(state, 'Listening to the video');
      assert(await page.evaluate(() => document.querySelector('video').paused));
      await t.until(state, '4 sentences, English');
      assert.equal(await page.locator('#transcript li').count(), 4);
      assert.equal(await page.innerText('#transcript mark'), 'maybe');
    });
    await t.check('each sentence reaches the app once, in time', async () => {
      await page.click('#clear-log'); await seek(0);
      await t.until(heard, 'First Second Third Fourth', 14000);
      await wait(800);
      assert.equal(await heard(), 'First Second Third Fourth');
    });
    await t.check('jumping keeps in sync, without repeats', async () => {
      await page.click('#clear-log'); await seek(3.9);
      await t.until(heard, 'Third');
      assert.equal(await heard(), 'Third');
      await page.click('#clear-log'); await page.click('#transcript li:nth-child(2) .time');
      await t.until(heard, 'Second');
      assert.equal(await heard(), 'Second');
      await page.click('#clear-log'); await page.click('#restart');
      await t.until(heard, 'First Second');
      assert.equal(await heard(), 'First Second');
    });
    await t.check('a line can be corrected, and the app hears the correction', async () => {
      await page.click('#transcript li:nth-child(1) .edit');
      await page.fill('#transcript li:nth-child(1) input', 'Better sentence.');
      await page.keyboard.press('Enter');
      await page.click('#clear-log'); await page.click('#restart');
      await t.until(heard, 'Better');
    });
    await t.check('export', async () => {
      const read = async (id) => { const [d] = await Promise.all([page.waitForEvent('download'), page.click(id)]); return fs.readFileSync(await d.path(), 'utf8'); };
      assert((await read('#export-text')).startsWith('0:00  Better sentence.'));
      assert((await read('#export-subtitles')).includes('00:00:02,000 --> 00:00:03,000\nSecond maybe sentence.'));
    });
    await t.shot('speech');
    await t.check('the transcript is still there after a reload', async () => {
      await page.reload(); await page.waitForSelector('html[data-ready]', { state: 'attached' });
      await t.load(); await t.openOptions();
      await t.until(state, '4 sentences, English');
      assert((await page.innerText('#transcript')).includes('Better sentence.'));
    });
    await t.check('warns when an app knows only English', async () => {
      await t.app('told-me'); await page.selectOption('#speech-language', 'fr');
      await t.until(() => page.innerText('#speech-only'), 'only English, but this is French');
      await t.app('ask-first'); await t.until(() => page.innerText('#speech-only'), 'only English, French, Polish, and Arabic');
      await t.app('catch-up');
      assert(await page.locator('#speech-only').isHidden());
    });
    await t.check('Quick: the small model, and Accurate does not take its text', async () => {
      await page.selectOption('#speech-language', ''); await page.click('#mute');
      await t.load(await video('color=0x2b3540:s=640x360:r=10:d=9', 'sine=f=300:d=9'));
      await t.until(state, '546 MB'); assert.equal(await page.innerText('#speech-quick'), 'Quick try: 101 MB, English');
      await page.click('#speech-quick'); await t.until(state, 'Made by the quick model');
      assert((await t.log()).includes('Moonshine Base is ready')); assert(await page.locator('#speech-quick').isHidden());
      await page.selectOption('#speech-mode', 'accurate'); await t.until(state, 'Not transcribed yet');
      assert(await page.locator('#transcript').isHidden());
      await page.selectOption('#speech-mode', 'quick'); await t.until(state, 'Made by the quick model');
    });
    await t.check('Realistic Halo: the text comes 4.5 seconds late', async () => {
      await page.check('#realistic'); await page.click('#clear-log'); await page.click('#restart');
      await wait(3500); assert.equal(await heard(), '');
      await t.until(heard, 'First', 4000); const at = await currentTime(page); assert(at >= 6 && at < 7, `${at}`);
      await t.until(heard, 'First Second Third Fourth', 9000); // the last one after the video has ended
      assert(await page.evaluate(() => document.querySelector('video').ended));
      await page.uncheck('#realistic'); await page.click('#clear-log'); await page.click('#restart');
      await t.until(heard, 'First'); assert(await currentTime(page) < 2.2);
    });
    await t.check('typing still works', async () => { await page.click('#clear-log'); await t.say('typed words'); await t.until(t.screen, 'typed'); });
  },
  live: async (t) => {
    const { page } = t;
    const state = () => page.innerText('#speech-state');
    await t.app('catch-up');
    await page.click('#webcam');
    await t.check('the webcam is live, and shows how late the text is', async () => {
      await t.until(state, 'Not listening yet');
      await page.click('#speech-go');
      await t.until(state, 'seconds after the voice', 9000);
      const late = parseFloat(/comes ([\d.]+)/.exec(await state())[1]);
      assert(late >= 0.6 && late < 1.6, `${late}`);
      await t.until(() => page.innerText('#transcript'), 'Live 2.');
      await t.until(t.screen, 'Live');
    });
    await t.check('stops when asked', async () => {
      await page.click('#speech-cancel');
      await t.until(state, 'Not listening yet');
      const lines = await page.locator('#transcript li').count();
      await wait(2500);
      assert.equal(await page.locator('#transcript li').count(), lines);
    });
  },

  async welcome(t) {
    const { page, check } = t;
    const video = () => page.evaluate(() => document.documentElement.dataset.video);
    await check('shows what it is, and no developer tools', async () => {
      assert(await page.isVisible('#start-demo') && await page.isVisible('#poster'));
      for (const id of ['#log', '#camera', '#paste', '#tab-tests', '#usage']) assert(await page.locator(id).isHidden(), id);
      assert(await page.evaluate(() => document.getElementById('poster').naturalWidth > 1000 && document.fonts.check('16px Hanken')));
    });
    await check('a press without a video says what to do', async () => {
      await t.press('single'); await t.until(() => page.textContent('#toast'), 'First watch a demo');
    });
    await check('each app has all it needs in the gallery', async () => {
      const APPS = path.join(ROOT, 'emulator/apps');
      const clips = JSON.parse(fs.readFileSync(path.join(ROOT, 'emulator/test-videos/clips/clips.json')));
      for (const id of JSON.parse(fs.readFileSync(path.join(APPS, 'index.json')))) {
        const app = JSON.parse(fs.readFileSync(path.join(APPS, id, 'manifest.json')));
        const code = fs.readFileSync(path.join(APPS, id, 'app.js'), 'utf8');
        assert(app.name && app.group && app.icon && app.description.length < 120, id);
        for (const [kind, method] of [['single', 'onSingle'], ['double', 'onDouble'], ['long', 'onLong']]) {
          assert.equal(Boolean(app.buttons[kind]), code.includes(method), `${id} ${kind}`);
          assert((app.buttons[kind] ?? '').length < 36, `${id} ${kind}`);
        }
        assert(clips.some((c) => (app.demo ? c.id === app.demo.clip : c.app === id && c.letter === 'A')), `${id} has no demo`);
      }
    });
    await check('search finds apps by what they solve, Enter opens the first', async () => {
      await page.click('#browse'); await page.fill('#search', 'zzz');
      assert(await page.isVisible('#gallery-none'));
      await page.fill('#search', 'price');
      assert((await page.innerText('#gallery-list')).includes('Number Lock'));
      await page.fill('#search', 'number lock'); await page.press('#search', 'Enter');
      await t.until(() => page.innerText('#app-name'), 'Number Lock'); assert(await page.locator('#gallery').isHidden());
      await t.until(video, 'demo');
    });
    await check('the licences page has working links', async () => {
      const at = page.url(); const errors = [];
      await page.goto(`${at}privacy.html`); assert((await page.innerText('h2')) === 'Privacy');
      await page.goto(`${at}licences.html`);
      for (const link of await page.locator('a:not([href^=http])').evaluateAll((all) => all.map((a) => a.href))) {
        const answer = await page.request.get(link); if (!answer.ok()) errors.push(link);
      }
      assert.deepEqual(errors, []); await page.goto(at); await page.waitForSelector('html[data-ready]', { state: 'attached' });
    });
  },

  async 'slow start'(t) {
    const { page, check } = t;
    const slow = (route) => setTimeout(() => route.continue().catch(() => {}), 1500);
    await check('buttons and a video work while the list of apps is still loading', async () => {
      await page.context().route('**/manifest.json', slow);
      await page.reload();
      assert(await page.isDisabled('#browse') && await page.isDisabled('#start-demo'));
      await page.setInputFiles('#file', VIDEO); await t.press('single'); await page.click('#restart');
      await t.app('hello'); await t.until(t.screen, 'Hello!');
      await page.context().unroute('**/manifest.json', slow);
    });
  },

  async demo(t) {
    const { page, check } = t;
    const bar = () => page.innerText('#demo');
    const demo = () => page.waitForSelector('html[data-video=demo]', { state: 'attached' });
    const asked = [];
    page.on('request', (r) => { if (/anthropic|huggingface/.test(r.url())) asked.push(r.url()); });
    await check('one click plays a demo with speech, without a download', async () => {
      await page.click('#start-demo'); await demo();
      await t.until(bar, 'Demo of Told Me'); await t.until(t.screen, 'Step 1 of', 20000);
      assert(await page.isVisible('#transcript') && await page.locator('#speech-options').isHidden() && await page.locator('#speech-go').isHidden());
    });
    await check('after a jump it goes on from there', async () => {
      await page.fill('#seek', '950'); await t.until(bar, 'That was the demo', 15000); assert(await page.isVisible('#demo-again'));
      await page.click('#demo-again'); await t.until(bar, 'Demo of Told Me');
      await t.until(async () => String(await currentTime(page) < 5), 'true');
    });
    await check('an AI app shows a pretend answer, asks nobody, and needs no key', async () => {
      await t.app('cooking-assistant'); await t.until(bar, 'Demo of Cooking'); await t.until(t.screen, 'soup', 15000);
      assert.equal(await page.innerText('#usage'), 'AI questions: 0'); assert(await page.isVisible('#add-key'));
      await t.press('long'); await t.until(t.screen, 'Press for'); await t.press('single'); await t.until(t.screen, 'soup'); // more presses than planned
      await t.until(bar, 'That was the demo', 60000); await t.press('long'); await t.until(t.screen, 'Press for'); await t.press('single'); await t.until(t.screen, 'soup');
    });
    await check('own video: stays, and the demo offers the way back', async () => {
      await t.load(); assert(await page.locator('#demo').isHidden());
      await t.app('told-me'); await wait(500); assert.equal(await page.evaluate(() => document.documentElement.dataset.video), 'file');
      assert(await page.isVisible('#speech-options'));
      await page.click('#watch-demo'); await demo(); await t.until(bar, 'Back to my video');
      await page.click('#demo-own'); await page.waitForSelector('html[data-video=file]', { state: 'attached' });
    });
    await check('a video opened while a demo loads wins', async () => {
      const slow = (route) => setTimeout(() => route.continue(), 900);
      await page.context().route('**/clips/*.webm', slow);
      await page.click('#watch-demo'); await t.load(); await wait(1500);
      assert.equal(await page.evaluate(() => document.documentElement.dataset.video), 'file');
      assert(await page.locator('#loading').isHidden() && await page.locator('#demo').isHidden());
      await page.context().unroute('**/clips/*.webm', slow);
    });
    await check('nothing was asked or downloaded elsewhere', async () => assert.deepEqual(asked, []));
  },

  async choices(t) {
    const { page, check } = t;
    await t.load();
    await check('deleting needs a second click, and says it is done', async () => {
      await page.click('#open-settings'); await page.fill('#key', KEY); await page.click('#save-settings');
      assert(await page.locator('#app-ai').isHidden());
      await page.click('#open-settings'); await page.click('#forget-key');
      assert.equal(await page.innerText('#forget-key'), 'Sure? Click again'); assert.equal(await page.inputValue('#key'), KEY);
      await page.click('#forget-key'); await t.until(() => page.innerText('#settings-said'), 'deleted');
      assert.equal(await page.inputValue('#key'), '');
    });
    await check('Cancel in the settings changes nothing', async () => {
      await page.uncheck('#speech-graphics'); await page.uncheck('#round'); await page.click('#settings [value=cancel]');
      await page.click('#open-settings'); assert(await page.isChecked('#speech-graphics') && await page.isChecked('#round')); await page.keyboard.press('Escape');
    });
    await check('dimming: behind the text, and remembered', async () => {
      await page.check('#dim');
      const [a, b] = await Promise.all(['#overlay', '#shade'].map((id) => page.locator(id).boundingBox())); assert.deepEqual(a, b);
      await page.reload(); await page.waitForSelector('html[data-ready]', { state: 'attached' }); assert(await page.isChecked('#dim'));
    });
    await check('full screen, by button and key', async () => {
      await t.load(); await page.click('#full'); await t.until(() => page.evaluate(() => document.fullscreenElement?.id ?? ''), 'view');
      await page.keyboard.press('f'); await page.waitForFunction(() => !document.fullscreenElement);
    });
    await check('where the graphics card cannot draw, the processor does', async () => {
      const other = await page.context().newPage();
      // As Safari does on a virtual Mac: such a canvas stays empty, and reading it fails.
      await other.addInitScript(() => {
        for (const type of [HTMLCanvasElement, OffscreenCanvas]) {
          const original = type.prototype.getContext;
          type.prototype.getContext = function getContext(kind, options) {
            const context = original.call(this, kind, options);
            if (kind === '2d' && !options?.willReadFrequently) {
              context.drawImage = () => {}; context.fillRect = () => {}; context.fillText = () => {};
              context.getImageData = () => { throw new DOMException('broken', 'InvalidStateError'); };
            }
            return context;
          };
        }
      });
      await other.goto(page.url()); await other.waitForSelector('html[data-ready]', { state: 'attached' });
      await other.click('#browse'); await other.click('[data-app="object-labels"]');
      await t.until(() => other.getAttribute('#display', 'aria-label'), 'laptop', 30000); assert(await other.isVisible('#graphics') && await page.locator('#graphics').isHidden()); await other.close();
    });
    await check('opens a video that gives no picture before it plays, as on an iPhone', async () => {
      const other = await page.context().newPage();
      await other.addInitScript(() => {
        // Hides "there is a picture" until play() was called for this video.
        const { get } = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'readyState');
        const { play } = HTMLMediaElement.prototype;
        let played = false;
        Object.defineProperty(HTMLMediaElement.prototype, 'readyState', { get() { return played ? get.call(this) : Math.min(1, get.call(this)); } });
        document.addEventListener('loadstart', () => { played = false; }, true);
        document.addEventListener('loadeddata', (e) => { if (!played) e.stopImmediatePropagation(); }, true);
        HTMLMediaElement.prototype.play = function playNow() {
          if (!played) { played = true; setTimeout(() => this.dispatchEvent(new Event('loadeddata')), 50); }
          return play.call(this);
        };
      });
      await other.goto(page.url()); await other.waitForSelector('html[data-ready]', { state: 'attached' });
      await other.click('#start-demo'); await other.waitForSelector('html[data-video=demo]', { state: 'attached', timeout: 10000 });
      await t.until(() => other.getAttribute('#display', 'aria-label'), 'Step 1 of', 30000);
      assert.equal(await other.evaluate(() => document.getElementById('video').muted), false); await other.close();
    });
    await check('a browser without WebM gets the demos as MP4', async () => {
      const other = await page.context().newPage();
      await other.addInitScript(() => { HTMLMediaElement.prototype.canPlayType = (type) => (type.includes('webm') ? '' : 'probably'); });
      await other.goto(page.url()); await other.waitForSelector('html[data-ready]', { state: 'attached' });
      const [request] = await Promise.all([other.waitForRequest(/clips\/.*\.(webm|mp4)$/), other.click('#start-demo')]);
      assert(request.url().endsWith('.mp4'), request.url()); await other.close();
    });
    await check('a browser that blocks saved data gets an explanation', async () => {
      const other = await page.context().newPage();
      await other.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }); });
      await other.goto(page.url()); await t.until(() => other.innerText('#notice'), 'blocks saved data'); await other.close();
    });
  },

  async videos(t) {
    const { page, check } = t;
    const state = () => page.innerText('#test-state');
    const results = () => page.locator('#test-rows tr').evaluateAll((rows) => rows.map((r) => r.dataset.result ?? ''));
    const asked = [];
    page.on('request', (r) => { if (r.url().includes('anthropic')) asked.push(r.url()); });
    await check('18 apps have a clip A and B, each below 3 MB', async () => {
      const folder = path.join(ROOT, 'emulator/test-videos/clips');
      const clips = JSON.parse(fs.readFileSync(path.join(folder, 'clips.json')));
      assert.equal(clips.length, 36);
      for (const { id, seconds, checks } of clips) {
        const { size } = fs.statSync(path.join(folder, `${id}.webm`));
        assert(size < 3e6 && size > 1e5, `${id} ${size}`);
        const mp4 = fs.statSync(path.join(folder, `${id}.mp4`)).size; // for iPhones without WebM
        assert(mp4 < 6e6 && mp4 > 1e5, `${id}.mp4 ${mp4}`);
        assert(seconds >= 20 && seconds <= 40 && checks.length, id);
      }
      await page.click('#tab-tests');
      await page.click('#browse'); const cards = await page.locator('#gallery [data-app]').evaluateAll((all) => all.map((c) => c.dataset.app)); await page.keyboard.press('Escape');
      const apps = await page.locator('#test-app option').evaluateAll((all) => all.map((o) => o.value));
      assert.equal(apps.length, 18);
      for (const app of apps) {
        await page.selectOption('#test-app', app);
        assert(await page.isEnabled('#test-a') && await page.isEnabled('#test-b'), app);
        assert(cards.includes(app), `there is no app ${app}`);
      }
    });
    await check('a clip is played, pressed and judged, with a pretend AI', async () => {
      await page.evaluate(() => localStorage.setItem('glasses-emulator:app:second-look:mine', '1'));
      await page.selectOption('#test-app', 'second-look'); await page.click('#test-a');
      await t.until(state, 'Testing', 15000);
      assert.equal(await page.innerText('#app-name'), 'Second Look');
      await t.until(state, 'of 2 passed', 60000);
      assert.deepEqual(await results(), ['pass', 'pass']);
      assert((await page.innerText('#test-rows tr:first-child td:nth-child(3)')).includes('red mug'));
      assert((await page.innerText('#test-result')).includes('not proof of real life'));
      assert.equal(asked.length, 0); assert((await page.innerText('#usage')).endsWith('0'));
      assert.equal(await page.evaluate(() => localStorage.getItem('glasses-emulator:app:second-look:mine')), '1');
    });
    await check('moving the video ends the test, Restart begins it again', async () => {
      await page.click('#restart'); await t.until(state, 'Testing');
      await page.locator('#test-rows tr:nth-child(2) .link').click();
      await t.until(state, 'was moved');
      await page.click('#restart'); await t.until(state, 'Testing');
      assert.deepEqual(await results(), ['', '']);
    });
    await check('a slow start of the app is not taken for a moved video', async () => {
      let delayed = 0;
      const slow = (route) => { delayed += 1; setTimeout(() => route.continue(), 700); };
      const url = '**/apps/second-look/app.js*';
      await page.context().route(url, slow);
      await page.click('#restart');
      if (await page.evaluate(() => document.getElementById('video').paused)) await page.click('#play');
      await page.waitForFunction(() => document.getElementById('video').currentTime > 1.8, null, { timeout: 15000 });
      await page.context().unroute(url, slow);
      assert(delayed > 0, 'the app was not slowed down');
      assert((await state()).startsWith('Testing'), await state());
    });
    await check('a speech app waits for the text, and a wrong result is a fail', async () => {
      await page.selectOption('#test-app', 'told-me'); await page.click('#test-b');
      await page.waitForSelector('#speech-panel:not([hidden])'); // goes to the button by itself
      assert((await page.textContent('#test-state')).includes('needs the speech'));
      await wait(700); assert(await page.evaluate(() => document.getElementById('video').paused));
      await page.click('#speech-go'); await page.waitForSelector('#tests:not([hidden])', { timeout: 15000 }); await t.until(state, 'Testing', 15000); // the pretend speech model hears something else
      await t.until(async () => (await results())[0], 'fail', 30000);
      await t.shot('test-videos');
    });
    await check('closing the test gives the normal emulator back', async () => {
      await page.click('#test-close');
      assert(await page.locator('#test-result').isHidden() && await page.locator('#stage').isHidden());
      await t.load(); await t.until(() => page.innerText('#time'), '0:01 /');
      assert.equal(await state(), '');
    });
  },
};

// The page as a new visitor sees it: without the developer tools.
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const OPTIONS = {
  welcome: { tools: false }, demo: { tools: false }, choices: { tools: false },
  'look: phone': { tools: false, ...PHONE },
  'look: phone, dark': { tools: false, ...PHONE, colorScheme: 'dark' },
  'look: narrow': { tools: false, viewport: { width: 320, height: 640 } },
  'look: laptop': { tools: false, viewport: { width: 1366, height: 768 } },
  'look: laptop, dark': { tools: false, viewport: { width: 1366, height: 768 }, colorScheme: 'dark' },
};

/** Texts that are hard to read, things without a name, and buttons too small for a finger. */
function findFlaws(isPhone) {
  const flaws = [];
  const numbers = (color) => color.match(/[\d.]+/g).map(Number);
  const over = ([r, g, b, a = 1], under) => [r, g, b].map((v, i) => v * a + under[i] * (1 - a));
  const behind = (el) => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) {
      const color = numbers(getComputedStyle(e).backgroundColor);
      if (color[3] === 0) continue;
      layers.push(color);
      if ((color[3] ?? 1) === 1) break;
    }
    return layers.reverse().reduce((under, color) => over(color, under), [255, 255, 255]);
  };
  const light = (color) => {
    const [r, g, b] = color.map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const root = document.querySelector('dialog[open]') ?? document.body;
  for (const el of root.querySelectorAll('*')) {
    if (!el.checkVisibility() || el.closest('.unseen, .hidden-input, [aria-hidden=true], svg, :disabled')) continue;
    const name = `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''} "${el.textContent.trim().slice(0, 30)}"`;
    if ([...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && el.getClientRects().length && getComputedStyle(el).fontSize !== '0px') {
      const back = behind(el);
      const [a, b] = [light(over(numbers(getComputedStyle(el).color), back)), light(back)].sort((x, y) => y - x);
      const contrast = (a + 0.05) / (b + 0.05);
      if (contrast < 4.5) flaws.push(`contrast ${contrast.toFixed(1)}: ${name}`);
    }
    if (!el.matches('button, a, input, select, textarea, summary, [role=switch], label.btn')) continue;
    const label = el.getAttribute('aria-label') || el.textContent.trim() || [...(el.labels ?? [])].map((l) => l.textContent.trim()).join('') || el.title;
    if (!label) flaws.push(`no name: ${name}`);
    const { width, height } = el.getBoundingClientRect();
    if (isPhone && !el.matches('p a, summary, #transcript *') && !el.closest('label.switch') && (width < 36 || height < 32)) flaws.push(`small ${width.toFixed()}x${height.toFixed()}: ${name}`);
  }
  if (document.documentElement.scrollWidth > window.innerWidth) flaws.push(`wider than the screen: ${document.documentElement.scrollWidth}`);
  return flaws;
}
async function look(t) {
  const { page, check } = t;
  const phone = page.viewportSize().width < 700;
  const flawless = async () => assert.deepEqual(await page.evaluate(findFlaws, phone), []);
  await check('welcome', flawless);
  await check('gallery, help and settings', async () => {
    for (const button of ['#browse', '#open-help', '#open-settings']) {
      await page.click(button); await flawless(); await page.keyboard.press('Escape');
    }
  });
  await check('demo, own video, a crashed app and the developer tools', async () => {
    await t.app('told-me'); await page.waitForSelector('html[data-video=demo]', { state: 'attached' });
    await wait(600); await flawless();
    if (phone) assert((await page.locator('#stage').boundingBox()).y >= 0, 'the video is out of view');
    await t.load(); await t.app('second-look'); await flawless();
    await t.app('test-crash'); await t.until(() => page.evaluate(() => String(document.getElementById('display').getAttribute('aria-label'))), 'empty');
    await wait(500); await t.press('single'); await t.until(t.state, 'The app stopped'); await flawless();
    await page.click('#tools'); await flawless();
    await page.click('#tab-tests'); await flawless();
  });
}
for (const name of Object.keys(OPTIONS)) if (name.startsWith('look')) groups[name] = look;

(async () => {
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=1280x720:r=30:d=12', '-f', 'lavfi', '-i', 'sine=f=440:d=12', '-c:v', 'libvpx', '-b:v', '2M', '-deadline', 'realtime', '-cpu-used', '8', '-c:a', 'libvorbis', VIDEO]);
  await new Promise((r) => { server.listen(0, r); });
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=user-gesture-required'] });
  const jobs = Object.entries(groups);
  for (const [id, test] of Object.entries(APP_TESTS)) {
    jobs.push([id, async (t) => {
      await t.app(id);
      await t.check('works', () => test(t, { assert, wait, video, calm: () => video('color=0x2b3540:s=640x360:r=10:d=20', 'anullsrc=d=20'), photos: PHOTOS, fakeAi: () => fakeAi(t.page) }));
      await t.shot(`app-${id}`);
    }]);
  }
  const queue = ONLY ? jobs.filter(([name]) => ONLY.includes(name)) : jobs;
  assert(queue.length >= (ONLY?.length ?? 1), 'unknown name in --only');
  async function work([name, run]) {
    const t = await open(browser, name, OPTIONS[name]);
    try { await run(t); } catch (e) { failures.push(name); console.log(`FAIL  ${name}: ${e.stack}`); }
    const real = t.problems.filter((p) => !/status of 40[01]|^INFO:/.test(p));
    if (real.length) { failures.push(`${name}: errors`); console.log(`FAIL  ${name}: page errors: ${real.join(' | ')}`); }
    await t.page.context().close();
  }
  await Promise.all(Array.from({ length: 5 }, async () => { while (queue.length) await work(queue.shift()); }));
  if (missing.length) { failures.push('missing files'); console.log('FAIL  missing files:', missing); }
  await browser.close();
  server.close();
  fs.rmSync(TMP, { recursive: true });
  console.log(failures.length ? `\n${failures.length} FAILED` : '\nAll passed');
  process.exit(failures.length ? 1 : 0);
})();
