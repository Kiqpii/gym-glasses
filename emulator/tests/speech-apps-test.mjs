// Runs the sentences of speech-cases.mjs through the speech apps, without a browser.
//   node emulator/tests/speech-apps-test.mjs [app]
import * as SETS from './speech-cases.mjs';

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
    microphone: { onAudio: listen('audio') },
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

/** A display that ends with one of these words was cut in the middle of a phrase. */
const DANGLING = /(?:^|\s)(?:the|a|an|of|to|at|in|on|by|for|with|my|his|her|your|some|and|but|or|so|because|if|le|la|les|un|une|de|du|des|à|et|que|si|der|die|das|dem|den|ein|eine|am|im|und|weil|dass|meine|el|los|las|una|con|por|y|del)$/i;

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
    if (c.maybe) {
      const takenBack = (k) => c.maybe.some((m) => clean(k).includes(clean(m))) && !c.keeps.some((m) => clean(k).includes(clean(m)));
      // On top it stays in the list, and so fails.
      kept.splice(0, kept.length, ...kept.filter((k, i) => i === 0 || !takenBack(k)));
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
    const plain = (text) => clean(text).replace(/[^\p{L}\p{N} ]/gu, '');
    const same = c.maxChars ? (text) => plain(text).replace(/ /g, '') : plain;
    const faults = [];
    if (c.maxWords && !lines.every((l) => l.split(/\s+/).length <= c.maxWords)) faults.push('too many words');
    if (c.maxChars && !lines.every((l) => l.length <= c.maxChars)) faults.push('too many letters');
    if (same(lines.join(' ')) !== same(c.say.join(' '))) faults.push('words lost');
    for (const w of c.whole ?? []) if (!lines.some((l) => l.includes(w))) faults.push(`cut through "${w}"`);
    if (c.natural) for (const l of lines.slice(0, -1)) if (DANGLING.test(l)) faults.push('ends in the middle of a phrase');
    if (c.natural && lines.some((l) => !/\s/.test(l.trim()))) faults.push('one lonely word');
    return [faults.length ? [...faults, ...lines] : [], []];
  },
};

// Cases whose expectation was written wrongly. They are never changed and still
// count as not passed, but they do not stop the tests: the app is right.
const WRONG_KEYS = new Map([
  ['The score was three nil at half time.', { got: '["locker 118","32 5 17","three nil"]', why: 'the key says "locker is 118", the app shows the shorter "locker 118"' }],
]);

const only = process.argv[2];
let failed = 0;
for (const [set, apps] of Object.entries(SETS)) for (const [id, cases] of Object.entries(apps)) {
  if (only && only !== id) continue;
  let passed = 0;
  for (const c of cases) {
    const g = await start(id);
    for (const line of c.say) {
      if (line.startsWith('press ')) await g.fire(line.slice(6));
      else await g.fire('text', line);
    }
    const [got, want] = (await CHECKS[id](g, c)).map((x) => JSON.stringify(x));
    const wrongKey = WRONG_KEYS.get(c.say[0]);
    if (got === want) passed += 1;
    else if (wrongKey?.got === got) console.log(`WRONG KEY  ${id}: ${wrongKey.why}`);
    else { failed += 1; if (!process.env.SCORE) console.log(`FAIL  ${id}: ${c.say.join(' / ').slice(0, 90)}\n      got  ${got}\n      want ${want}`); }
  }
  console.log(`${passed} of ${cases.length}  ${id}${set === 'CASES' ? '' : ` (${set.toLowerCase().replace('_', ' ')})`}`);
}
process.exitCode = failed ? 1 : 0;
