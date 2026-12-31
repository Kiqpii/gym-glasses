// Uses the phone app like a person would, in a real browser at phone size.
//   node tests/browser-test.cjs [screenshot folder]
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SHOTS = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const missing = [];
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(ROOT, url.replace(/^\/gym-glasses/, ''), url.endsWith('/') ? 'index.html' : '');
  if (!url.startsWith('/gym-glasses/') || !fs.existsSync(file)) { missing.push(url); res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'text/plain' });
  res.end(fs.readFileSync(file));
});
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

(async () => {
  await new Promise((r) => { server.listen(0, r); });
  const home = `http://localhost:${server.address().port}/gym-glasses/`;
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, acceptDownloads: true });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  let failed = 0;
  const check = async (what, run) => {
    try { await run(); console.log(`ok    ${what}`); } catch (e) {
      failed += 1;
      console.log(`FAIL  ${what}\n      ${e.message.split('\n').slice(0, 4).join('\n      ')}`);
    }
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `gym-${what.replace(/\W+/g, '-')}.png`) });
  };
  const glasses = () => page.getAttribute('#glasses', 'aria-label');
  const sees = async (text) => {
    const end = Date.now() + 4000;
    while (Date.now() < end) { if ((await glasses()).includes(text)) return; await wait(50); }
    throw new Error(`the glasses never showed "${text}", but: ${await glasses()}`);
  };
  const press = () => page.tap('#glasses-button');
  const hold = async () => {
    const box = await page.locator('#glasses-button').boundingBox();
    await page.mouse.move(box.x + 50, box.y + 50); await page.mouse.down(); await wait(750); await page.mouse.up();
  };
  const twice = async () => {
    const box = await page.locator('#glasses-button').boundingBox();
    await page.mouse.dblclick(box.x + 50, box.y + 50, { delay: 30 });
  };

  await page.goto(home);
  await check('the first visit explains the button, later ones do not', async () => {
    await page.waitForSelector('#help[open]');
    await page.tap('#help .btn');
    await page.reload(); await page.waitForSelector('#screen-workouts:not([hidden])');
    assert.equal(await page.locator('#help[open]').count(), 0);
  });
  await check('a ready-made workout can be added and changed', async () => {
    await page.tap('#new-workout'); await page.tap('.template:has-text("At home")');
    assert.equal(await page.inputValue('#workout-name'), 'At home');
    assert.equal(await page.locator('.exercise').count(), 5);
    await page.fill('#workout-name', 'Morning');
    await page.tap('.exercise >> nth=1 >> summary');
    const card = page.locator('.exercise >> nth=1');
    await card.locator('[aria-label="More: Reps"]').tap();
    await card.locator('[aria-label="More: Weight (kg)"]').tap();
    await card.locator('[aria-label="Less: Rest (seconds)"]').tap();
    assert.equal(await card.locator('summary .soft').innerText(), '3 × 11, 2.5 kg, 0:45 rest');
    await card.locator('input[aria-label="Weight (kg)"]').fill('12,5');
    assert((await card.locator('summary .soft').innerText()).includes('12.5 kg'));
  });
  await check('exercises move, and a delete can be undone', async () => {
    const names = () => page.locator('.exercise summary strong').allInnerTexts();
    await page.tap('[aria-label="Move Push-up up"]');
    assert.deepEqual((await names()).slice(0, 2), ['Push-up', 'Squat']);
    await page.tap('[aria-label="Delete Push-up"]'); assert.equal((await names()).length, 4);
    await page.tap('#toast-undo');
    assert.deepEqual((await names()).slice(0, 2), ['Push-up', 'Squat']);
    await page.tap('#edit-back');
    assert((await page.innerText('#workout-list')).includes('Morning'));
  });
  await check('a workout with rests of 2 seconds, on the glasses', async () => {
    await page.evaluate(() => {
      const data = JSON.parse(localStorage['glasses-gym:data']);
      data.workouts = [{ id: 'w', name: 'Short', exercises: [{ id: 'a', name: 'Squat', sets: 2, reps: 8, rest: 2, weight: 60 }, { id: 'b', name: 'Row', sets: 2, reps: 12, rest: 60 }] }];
      localStorage['glasses-gym:data'] = JSON.stringify(data);
    });
    await page.reload(); await page.tap('[aria-label="Start Short"]');
    await sees('Squat, Set 1/2, 8 × 60 kg, GO');
    await press(); await sees('Next: set 2/2'); await sees('Set 2/2, 8 × 60 kg, GO');
    assert.equal(await page.locator('#progress .is-done').count(), 1);
    await wait(700); await press(); await sees('Row, Next: set 1/2');
  });
  await check('a rest can be skipped and undone, and survives a refresh', async () => {
    await wait(2300); await sees('Row, Set 1/2'); await press(); await sees('Next: set 2/2, 12 reps, 0:5');
    await page.reload(); await sees('Next: set 2/2, 12 reps, 0:5');
    await press(); await sees('Set 2/2, 12 reps, GO');
    await twice(); await sees('Next: set 2/2');
  });
  await check('leaving shows the workout in progress, counting down', async () => {
    await page.tap('#train-back');
    assert((await page.innerText('#resume')).includes('rest 0:'));
    await page.tap('#resume'); await sees('Row');
  });
  await check('holding on the last exercise finishes, and saves once', async () => {
    await hold(); await sees('DONE!, 3/4 sets');
    await twice(); await sees('Row'); await hold(); await sees('DONE!');
    await page.tap('#train-close');
    assert.equal(await page.locator('.past').count(), 1);
    await page.tap('.past summary'); assert((await page.innerText('.past ul')).includes('2/2 × 8, 60 kg'));
  });
  await check('ending early asks first, and an empty workout is not saved', async () => {
    await page.tap('[data-tab=workouts]'); await page.tap('[aria-label="Start Short"]');
    await page.tap('#train-end'); await page.tap('#ask-no'); await sees('GO');
    await page.tap('#train-end'); await page.tap('#ask-yes'); await sees('DONE!');
    assert.equal(await page.innerText('#train-close'), 'Close');
    await page.tap('#train-close'); await page.tap('[data-tab=history]');
    assert.equal(await page.locator('.past').count(), 1);
  });
  await check('pounds, a backup, delete everything, and the backup again', async () => {
    await page.tap('[data-tab=settings]'); await page.tap('.choice label:has([value=lb])');
    const [download] = await Promise.all([page.waitForEvent('download'), page.tap('#export')]);
    const file = path.join(fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'gym-')), 'backup.json');
    await download.saveAs(file);
    await page.tap('#erase'); await page.tap('#ask-no');
    await page.tap('#erase'); await page.tap('#ask-yes');
    assert((await page.innerText('#workout-list')).includes('Sample workout'));
    await page.tap('[data-tab=settings]'); await page.setInputFiles('#import', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('no') });
    await page.waitForSelector('#data-message:has-text("not valid")');
    await page.setInputFiles('#import', file);
    await page.waitForSelector('#data-message:has-text("Loaded 1 workout and 1 past workout.")');
    assert(await page.isChecked('[value=lb]'));
    await page.tap('[data-tab=workouts]'); assert((await page.innerText('#workout-list')).includes('Short'));
  });
  await check('fits small phones, big text and landscape', async () => {
    for (const [width, height] of [[320, 568], [844, 390], [390, 844], [820, 1180]]) {
      await page.setViewportSize({ width, height });
      for (const size of ['', '22px']) {
        await page.evaluate((s) => { document.body.style.fontSize = s; }, size);
        for (const tab of ['history', 'settings', 'workouts']) {
          await page.tap(`[data-tab=${tab}]`);
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${tab} is too wide at ${width}`);
        }
      }
      await page.evaluate(() => { document.body.style.fontSize = ''; });
      await page.tap('[aria-label="Start Short"]'); await sees('GO');
      const box = await page.locator('#glasses-button').boundingBox();
      assert(box.y + box.height <= height, `the button ends at ${box.y + box.height} of ${height}`);
      await page.tap('#train-end'); await page.tap('#ask-yes'); await page.tap('#train-close');
    }
  });
  await check('works offline, licences too', async () => {
    await page.evaluate(() => navigator.serviceWorker.ready); await wait(500);
    await context.setOffline(true); server.closeAllConnections(); 
    await page.reload(); await page.waitForSelector('[aria-label="Start Short"]');
    assert(await page.evaluate(async () => { await document.fonts.load('16px Hanken'); return document.fonts.check('16px Hanken'); }));
    await page.goto(`${home}licences.html`); assert((await page.innerText('body')).includes('Open Font License'));
    await context.setOffline(false);
  });
  await check('no errors, no missing files', async () => {
    assert.deepEqual(problems.filter((p) => !p.includes('ERR_INTERNET_DISCONNECTED')), []); assert.deepEqual(missing, []);
  });

  await browser.close();
  server.close();
  console.log(failed ? `${failed} failed` : 'All passed');
  process.exit(failed ? 1 : 0);
})();
