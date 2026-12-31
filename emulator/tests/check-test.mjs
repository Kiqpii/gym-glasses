// The judge of the test videos: node emulator/tests/check-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { has, judge, describe, plain } from '../js/check.js';

const seen = (...list) => list.map(([time, text, side = null]) => ({ time, text, side }));

test('text ignores capitals and end punctuation, but keeps [?] and 2/2', () => {
  assert.equal(plain('Hello,  World. Page 2/2!'), 'hello world page 2/2');
  assert.ok(has('Soup of the day [?] with bread', 'soup of the day [?]'));
  assert.ok(!has('Soup of the day', 'soup of the day [?]'));
  assert.ok(has('It’s 9:40', "it's 9:40"));
  assert.ok(has('room 214', 'two hundred|room 214'));
});
test('everything expected must be there at the same moment', () => {
  const check = { from: 1, until: 5, show: ['cup', 'left'] };
  assert.ok(judge(check, seen([2, 'cup | on the left']), []).pass);
  assert.ok(!judge(check, seen([2, 'cup'], [3, 'left']), []).pass);
  assert.ok(!judge(check, seen([0.5, 'cup left'], [2, ''], [6, 'cup left']), []).pass);
});
test('a forbidden text fails, also for one moment', () => {
  const check = { from: 0, until: 5, show: ['live'], never: ['stopped'] };
  assert.deepEqual(judge(check, seen([1, 'LIVE'], [2, 'STOPPED'], [3, 'LIVE']), []), { pass: false, actual: 'STOPPED' });
  assert.ok(judge(check, seen([1, 'LIVE'], [6, 'STOPPED']), []).pass);
});
test('a number must stay in its range the whole time', () => {
  const check = { from: 0, until: 5, range: ['(\\d+)%', 80, 100] };
  assert.ok(judge(check, seen([1, '85%'], [2, '91%']), []).pass);
  assert.ok(!judge(check, seen([1, '85%'], [2, '79%']), []).pass);
  assert.ok(!judge(check, seen([1, 'none']), []).pass);
});
test('the side of the light, and spoken text', () => {
  const left = { from: 0, until: 5, where: 'left' };
  assert.ok(judge(left, seen([1, 'a', 'left'], [2, 'a', 'left'], [3, 'a', null]), []).pass);
  assert.ok(!judge(left, seen([1, 'a', 'left'], [2, 'a', 'right']), []).pass);
  assert.ok(!judge(left, seen([1, '']), []).pass);
  const said = { from: 2, until: 5, said: ['what came after'] };
  assert.ok(judge(said, seen([3, '']), [{ time: 3, text: 'What came after that?' }]).pass);
  assert.ok(!judge(said, seen([3, '']), [{ time: 1, text: 'What came after that?' }]).pass);
});
test('nothing measured is never a pass', () => {
  assert.ok(!judge({ from: 1, until: 2, never: ['x'] }, seen([5, 'y']), []).pass);
  assert.match(describe({ show: ['a|b'], never: ['c'] }), /“a” or “b”, never “c”/);
});
