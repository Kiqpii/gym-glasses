// node render.cjs <work> <out folder> clip-id[,clip-id] [--stills=2,10,20]
// Needs Playwright, ffmpeg, and three in <work>/node_modules. Sound comes from sound.py.
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs'); const http = require('http'); const path = require('path');
const [work, out, ids, stills] = process.argv.slice(2); const FPS = 24;
const server = http.createServer((q, r) => { const u = q.url.split('?')[0]; const f = u === '/' ? null : u.startsWith('/three/') ? path.join(work, 'node_modules', u) : path.join(__dirname, u); r.setHeader('content-type', f ? 'text/javascript' : 'text/html'); if (!f) return r.end('<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>'); return fs.createReadStream(f).on('error', () => { r.statusCode = 404; r.end(); }).pipe(r); });
(async () => {
  await new Promise((k) => { server.listen(0, k); }); const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const script = JSON.parse(fs.readFileSync(`${work}/script.json`)); fs.mkdirSync(out, { recursive: true });
  for (const id of ids === 'all' ? script.map((c) => c.id) : ids.split(',')) {
    const clip = script.find((c) => c.id === id); const page = await browser.newPage(); page.on('pageerror', (e) => console.log(id, 'ERROR', e.message)); await page.goto(`http://localhost:${server.address().port}/`);
    await page.evaluate(async ([c, m]) => { window.film = await import('/film.js'); window.film.start(c, m); }, [clip, JSON.parse(fs.readFileSync(`${work}/sound/${id}.json`)).mouths]); const picture = (n) => page.evaluate(([k, f]) => window.film.frame(k, f), [n, FPS]).then((b) => Buffer.from(b, 'base64'));
    const began = Date.now();
    if (stills) { for (const s of stills.split('=')[1].split(',')) fs.writeFileSync(`${out}/${id}-${s}.jpg`, await picture(Math.round(s * FPS))); } else {
      const raw = `${out}/${id}.mkv`; const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', FPS, '-i', '-', '-c:v', 'copy', raw], { stdio: ['pipe', 'inherit', 'inherit'] }); const total = clip.seconds * FPS;
      for (let n = 0; n < total; n += 1) if (!ff.stdin.write(await picture(n))) await new Promise((k) => { ff.stdin.once('drain', k); }); ff.stdin.end(); await new Promise((k) => { ff.on('close', k); });
    }
    console.log(id, Math.round((Date.now() - began) / 1000), 's'); await page.close();
  }
  await browser.close(); server.close();
})();
