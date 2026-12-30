// Runs the sentences of speech-cases.mjs through the speech apps, without a browser.
//   node emulator/tests/speech-apps-test.mjs [app]
import { CASES, FRESH } from './speech-cases.mjs';

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const clean = (text) => text.toLowerCase().replace(/\s+/g, ' ').trim();

/** Starts an app with pretend glasses. Timers run only when asked. */
async function start(id) {
  const { default: app } = await import(`../apps/${id}/app.js`);
  const on = {};
  const seen = { screens: [], spoken: [], stored: {} };
  let shapes = [];
  let timers = [];
  const listen = (name) => (fn) => { on[name] = fn; return () => { delete on[name]; }; };
  const later = (ms, fn) => { const timer = { fn }; timers.push(timer); return () => { timers = timers.filter((t) => t !== timer); }; };
  const nothing = () => {};
  await app({
    display: {
      clear() { shapes = []; }, rect: nothing, circle: nothing, line: nothing,
      text: (text, x, y, o = {}) => shapes.push({ text: String(text), ...o }),
      textBox: (text, x, y, width, height, o = {}) => shapes.push({ text: String(text), ...o }),
      show() { seen.screens.push(shapes); },
    },
    button: { onSingle: listen('single'), onDouble: listen('double'), onLong: listen('long') },
    speech: { onText: listen('text') },
    speaker: { speak: async (text) => { seen.spoken.push(text); }, stop: nothing },
    storage: { get: async (key, other) => seen.stored[key] ?? other, set: async (key, value) => { seen.stored[key] = structuredClone(value); }, remove: nothing },
    timers: { after: later, every: later, wait: async () => {} },
    log: nothing,
  });
  return {
    seen,
    async fire(name, value) { await on[name]?.(value); await wait(0); },
    /** Lets the oldest timer end. */
    async tick() { const timer = timers.shift(); timer?.fn(); await wait(0); return Boolean(timer); },
  };
}

const screen = (g) => g.seen.screens.at(-1) ?? [];
const biggest = (g) => screen(g).reduce((a, b) => ((b.size ?? 24) > (a?.size ?? 24) ? b : a), null)?.text ?? '';

const CHECKS = {
  'told-me': (g, c) => [g.seen.stored.steps?.steps ?? [], c.steps],
  async 'number-lock'(g, c) {
    const kept = [];
    for (let i = 0; i < 12; i += 1) {
      const chosen = screen(g).find((s) => s.color === '#ffd400')?.text;
      if (!chosen || (kept.length && chosen === kept[0])) break;
      kept.push(chosen);
      await g.fire('single');
    }
    return [kept.map((k, i) => (c.keeps[i] && clean(k).includes(clean(c.keeps[i])) ? c.keeps[i] : k)), c.keeps];
  },
  'say-again'(g, c) {
    const text = biggest(g);
    const asks = /before that|the start|beginning/i.test(text) ? 'start' : /after that|the end|lost you|the rest/i.test(text) ? 'end' : 'none';
    return [[asks, clean(text).includes(clean(c.quotes)) ? c.quotes : text], [c.asks, c.quotes]];
  },
  'say-it-right': (g, c) => [g.seen.spoken.at(-1), c.spoken],
  async 'question-catcher'(g, c) {
    let open = 0;
    while (!/no open question/i.test(screen(g).map((s) => s.text).join(' ')) && open < 9) { open += 1; await g.fire('single'); }
    return [open, c.open];
  },
  'turn-lines'(g, c) {
    const text = biggest(g);
    if (c.maxWords) return [[text.split(/\s+/).length <= c.maxWords, text.endsWith(c.large)], [true, true]];
    return [text, c.large];
  },
  async 'catch-up'(g, c) {
    const shown = [];
    for (let i = 0; i < 40; i += 1) {
      const text = biggest(g);
      if (!/^Waiting for speech/.test(text)) shown.push(text);
      if (!(await g.tick())) break;
    }
    // The same line can stay while new ones arrive, so look at what changed.
    const lines = shown.filter((text, i) => i === 0 || text !== shown[i - 1]);
    if (!c.joined) return [lines, c.shown];
    const plain = (text) => clean(text).replace(/[^a-z0-9 ]/g, '');
    return [[lines.every((l) => l.split(/\s+/).length <= c.maxWords), plain(lines.join(' ')) === plain(c.say.join(' '))], [true, true]];
  },
};

const only = process.argv[2];
let failed = 0;
for (const [id, cases] of [...Object.entries(CASES), ...Object.entries(FRESH)]) {
  if (only && only !== id) continue;
  let passed = 0;
  for (const c of cases) {
    const g = await start(id);
    for (const line of c.say) {
      if (line.startsWith('press ')) await g.fire(line.slice(6));
      else await g.fire('text', line);
    }
    const [got, want] = (await CHECKS[id](g, c)).map((x) => JSON.stringify(x));
    if (got === want) passed += 1;
    else { failed += 1; if (!process.env.SCORE) console.log(`FAIL  ${id}: ${c.say.join(' / ').slice(0, 90)}\n      got  ${got}\n      want ${want}`); }
  }
  console.log(`${passed} of ${cases.length}  ${id}${cases === FRESH[id] ? ' (fresh)' : ''}`);
}
process.exitCode = failed ? 1 : 0;
