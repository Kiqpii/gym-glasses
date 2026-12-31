// Ask First may only photograph after a clear yes. Written before the app was changed.
//   node --test emulator/tests/ask-first-test.mjs
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import app from '../apps/ask-first/app.js';

const YES = ['Sure, go ahead!', 'Yes.', 'Yeah, no problem.', 'Okay', 'Of course, why not.', "I don't mind.", 'No worries, go for it.', 'yep that is fine', 'All right then.',
  'Oui, bien sûr.', "D'accord, vas-y.", 'Pas de problème.', 'Tak, jasne.', 'Nie ma problemu.', 'Proszę bardzo.', 'نعم، تفضل.', 'لا مشكلة', 'طبعًا'];
const NO = ['No.', "Oh no, please don't.", "I'd rather not.", 'Yes... no, wait.', 'Not really.', 'Absolutely not!', 'Um, not right now, okay?', 'Okay, but not my face.', 'Can you stop that?', 'I would prefer that you did not.', 'nope', 'Please dont', 'Delete it, please.',
  'Non merci.', 'Je préfère pas.', 'Arrêtez, s’il vous plaît.', 'Nie, dziękuję.', 'Proszę nie robić zdjęcia.', 'لا، شكرًا', 'لا أريد', 'توقف من فضلك'];
// Neither: the glasses keep waiting, and without a yes there is no photo.
const NEITHER = ['Are you sure?', 'What is that thing on your face?', 'Is it okay if I fix my hair first?', 'I know that place.', 'The weather is lovely today.',
  'So I told my sister that yes, she could borrow the car for the whole weekend if she wants.', 'Hello there', "J'aime ce parc.", 'Ładna pogoda.', 'الجو جميل اليوم',
  'I would like to take a photo. Is that okay?', 'Is that okay?']; // the glasses hear their own voice

/** Runs the app with pretend glasses and a clock that can be moved. */
async function start() {
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
  const on = {};
  const g = { shown: '', said: [], shots: 0 };
  let parts = [];
  const listen = (name) => (fn) => { on[name] = fn; };
  app({
    display: { clear() { parts = []; }, text: (t) => parts.push(t), textBox: (t) => parts.push(t), rect() {}, circle() {}, line() {}, show() { g.shown = parts.filter(Boolean).join(' | '); } },
    button: { onSingle: listen('single'), onDouble: listen('double'), onLong: listen('long') },
    camera: { capture: async () => { g.shots += 1; return { number: g.shots }; } },
    speaker: { speak(t) { g.said.push(t); return new Promise((r) => { setTimeout(r, 2500); }); }, stop() {} },
    speech: { onText: listen('speech') },
    timers: { after: (ms, f) => { const id = setTimeout(f, ms); return () => clearTimeout(id); }, every: (ms, f) => { const id = setInterval(f, ms); return () => clearInterval(id); }, wait: (ms) => new Promise((r) => { setTimeout(r, ms); }) },
    storage: { get: async (_, f) => f, set() {}, remove() {} },
    log() {},
  });
  g.do = (what, data) => on[what]?.(data);
  g.pass = async (seconds) => { for (let i = 0; i < seconds * 10; i += 1) { mock.timers.tick(100); for (let k = 0; k < 8; k += 1) await null; } };
  await g.pass(0.2);
  return g;
}
const scene = (name, run) => test(name, async () => { try { await run(await start()); } finally { mock.timers.reset(); } });
const has = (g, text) => assert(g.shown.includes(text), `"${text}" is not in "${g.shown}"`);

for (const say of YES) scene(`yes: ${say}`, async (g) => { g.do('single'); await g.pass(3); g.do('speech', say); await g.pass(5); assert.equal(g.shots, 1); has(g, '1 photo'); });
for (const say of NO) {
  scene(`no: ${say}`, async (g) => { g.do('single'); await g.pass(3); g.do('speech', say); await g.pass(20); assert.equal(g.shots, 0); has(g, '0 photos'); });
  scene(`late no: ${say}`, async (g) => { g.do('single'); await g.pass(3); g.do('speech', 'Sure'); await g.pass(5); has(g, '1 photo'); await g.pass(6); g.do('speech', say); await g.pass(0.2); has(g, '0 photos'); });
}
for (const say of NEITHER) scene(`neither: ${say}`, async (g) => { g.do('single'); await g.pass(3); g.do('speech', say); await g.pass(20); assert.equal(g.shots, 0); has(g, '0 photos'); });

scene('silence is not a yes', async (g) => { g.do('single'); await g.pass(30); assert.equal(g.shots, 0); has(g, 'No answer'); });
scene('a yes that arrives 4.5 seconds late still counts', async (g) => { g.do('single'); await g.pass(9); g.do('speech', 'Yes, okay.'); await g.pass(5); assert.equal(g.shots, 1); });
scene('no during the countdown', async (g) => { g.do('single'); await g.pass(3); g.do('speech', 'Sure'); await g.pass(1.5); has(g, 'Photo in'); g.do('speech', 'No, stop'); await g.pass(10); assert.equal(g.shots, 0); });
scene('the wearer saw a nod: a second press is a yes', async (g) => { g.do('single'); await g.pass(3); g.do('single'); await g.pass(5); assert.equal(g.shots, 1); });
scene('double press cancels', async (g) => { g.do('single'); await g.pass(3); g.do('double'); await g.pass(20); assert.equal(g.shots, 0); has(g, 'Cancelled'); });
scene('a yes without a question does nothing', async (g) => { g.do('speech', 'Yes'); await g.pass(20); assert.equal(g.shots, 0); });
scene('after a no, a yes of somebody else does nothing', async (g) => { g.do('single'); await g.pass(3); g.do('speech', 'No'); g.do('speech', 'Yes'); await g.pass(20); assert.equal(g.shots, 0); });
scene('a late no deletes only the newest photo', async (g) => {
  g.do('single'); await g.pass(3); g.do('speech', 'Yes'); await g.pass(30);
  g.do('single'); await g.pass(3); g.do('speech', 'Yes'); await g.pass(5); has(g, '2 photos');
  g.do('speech', 'No'); await g.pass(0.2); has(g, '1 photo');
});
scene('much later, a no in a conversation deletes nothing', async (g) => { g.do('single'); await g.pass(3); g.do('speech', 'Yes'); await g.pass(40); g.do('speech', 'No, I live in York.'); await g.pass(1); has(g, '1 photo'); });
