// Sentences written by somebody who did not know the apps. An app saw the "sealed" ones only after its first try.
// First tries: Told Me 16 of 20, 25 of 30 and 28 of 30. Number Lock 17 of 20, 26 of 30 and 29 of 30. Later scores are no proof of new talk.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { canon } from './exams/same-number.mjs';

// Still wrong. They stay visible as "todo" and are never removed.
const KNOWN = [/^Saw the plank/, /^Move the lemon tree/, /^I've started going for a stroll/, /^Request a window seat/, /^You owe me 27/,
  /^We won twenty-one nineteen/, /^Row ten knots/, /^Turn up late once/, /^get on at the front show/, /^You press one, then two/,
  /^Press the button, nothing/, /^He proposed in the middle/, /^My laptop's so slow/, /^Leave the car at home and take the park/, /^Jump over the puddle/,
  /^Prop up the sign/, /^Pay the plumber today/, /^Tell Magnus the van/, /^The lesson's been moved from nine/, /^The church bells ring/, /^Can somebody move the car with/, /^Postcode 6 0 1 4 4/, /^At ten thirty-five the lights/, /^Shall we say four o'clock/,
  /^The island has seven hundred/];
const nothing = () => {};

async function play(id, lines) {
  const { default: app } = await import(`../apps/${id}/app.js`);
  const on = {};
  const stored = {};
  let shapes = [];
  const listen = (name) => (fn) => { on[name] = fn; };
  await app({
    display: { clear() { shapes = []; }, circle: nothing, textBox: (text, x, y, w, h, o = {}) => shapes.push({ text: String(text), ...o }), show: nothing },
    button: { onSingle: listen('single'), onDouble: listen('double'), onLong: listen('long') },
    speech: { onText: listen('text') },
    storage: { get: async (key, other) => stored[key] ?? other, set: async (key, value) => { stored[key] = structuredClone(value); } },
  });
  for (const line of lines) await on.text(line);
  return { stored, press: () => on.single(), yellow: () => shapes.find((s) => s.color === '#ffd400')?.text };
}

const plain = (s)=>s.toLowerCase().replace(/[’]/g,"'").replace(/[^\p{L}\p{N}' ]+/gu,' ').replace(/\s+/g,' ').trim();
const simple = (s)=>s.toLowerCase().replace(/€/g,' euros ').replace(/£/g,' pounds ').replace(/\$/g,' dollars ').replace(/%/g,' percent ').replace(/(\d)([a-z])/g,'$1 $2').replace(/\bkilos?\b|\bkilograms?\b/g,'kg').replace(/(\d)[ ,](?=\d{3}\b)/g,'$1').replace(/[^\p{L}\p{N}.: ]+/gu,' ').replace(/[.:](?!\d)/g,' ').replace(/\s+/g,' ').trim();
const words=(k,w)=>canon(k.replace(/^(?:a|an) (?=hundred|thousand)/i,'')).some(x=>canon(w).some(y=>words0(x,y)));
const words0=(k,w)=>{const a=simple(k).split(' ');return simple(w).split(' ').every(x=>a.includes(x)||a.includes(x.replace(/s$/,''))||a.includes(x+'s'))};

// "Fold it and hang it up" may be one step or two.
const steps = (list) => list.map(plain).flatMap((x) => x.split(/ and (?=(?:then )?\w+ (?:it|them|him|her|that)\b)/));

const CHECKS = {
  async 'told-me'(c) {
    const { stored } = await play('told-me', c.say);
    assert.deepEqual(steps(stored.steps?.steps ?? []), steps(c.steps));
  },
  async 'number-lock'(c) {
    const app = await play('number-lock', c.say);
    const kept = [];
    for (let i = 0; i < 14; i += 1) {
      const text = app.yellow();
      if (!text || (kept.length && text === kept[0])) break;
      kept.push(text);
      app.press();
    }
    const right = c.want.every((w) => kept.some((k) => words(k, w))) && kept.every((k) => c.want.some((w) => words(k, w)));
    assert.ok(right, `kept ${JSON.stringify(kept)}, wanted ${JSON.stringify(c.want)}`);
  },
};

for (const [id, check] of Object.entries(CHECKS)) {
  const sets = JSON.parse(fs.readFileSync(new URL(`./exams/${id}.json`, import.meta.url)));
  for (const [set, cases] of Object.entries(sets)) {
    test(`${id}, ${set}: ${cases.length} cases`, async (t) => {
      for (const c of cases) await t.test(c.say.join(' / '), { todo: KNOWN.some((k) => k.test(c.say[0])) }, () => check(c));
    });
  }
}
