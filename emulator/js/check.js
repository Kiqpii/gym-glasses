// Compares what the glasses did with the answer key of a test video. Pure logic, no page.
const PLAIN = [[/[‘’]/g, "'"], [/[“”]/g, '"'], [/\s+/g, ' ']];
/** Capital letters and punctuation at the end of a word do not matter. "[?]" does. */
export function plain(text) {
  let result = text.toLowerCase();
  for (const [from, to] of PLAIN) result = result.replace(from, to);
  return result.replace(/(?<!\[)[.,!?;]+(?=[\s"']|$)/g, '').trim();
}
export const has = (text, wanted) => wanted.split('|').some((one) => plain(text).includes(plain(one)));

export const sideOf = (x) => (x < 0.42 ? 'left' : x > 0.58 ? 'right' : 'middle');

/** The answer key in words. */
export function describe(check) {
  const or = (s) => s.split('|').map((t) => `“${t}”`).join(' or ');
  const parts = [];
  if (check.show) parts.push(check.show.map(or).join(' and '));
  if (check.range) parts.push(`a number from ${check.range[1]} to ${check.range[2]}`);
  if (check.where) parts.push(check.where === 'middle' ? 'text in the middle' : `text on the ${check.where} side`);
  if (check.said) parts.push(`says aloud ${check.said.map(or).join(' and ')}`);
  if (check.never) parts.push(`never ${check.never.map(or).join(' or ')}`);
  return parts.join(', ');
}

/**
 * samples  [{ time, text, side }] in the order of time. side is null when nothing is lit.
 * spoken   [{ time, text }]
 * Returns { pass, actual }: actual is what was really there.
 */
export function judge(check, samples, spoken) {
  const inside = ({ time }) => time >= check.from && time <= check.until;
  const seen = samples.filter(inside);
  if (!seen.length) return { pass: false, actual: 'nothing was measured in this time' };
  const last = seen.at(-1).text || 'an empty display';
  if (check.never) {
    const bad = seen.find((s) => check.never.some((word) => has(s.text, word)));
    if (bad) return { pass: false, actual: bad.text };
  }
  if (check.show) {
    const found = (s) => check.show.filter((word) => has(s.text, word)).length;
    const best = seen.reduce((a, b) => (found(b) > found(a) ? b : a));
    if (found(best) < check.show.length) return { pass: false, actual: found(best) ? best.text : last };
    return { pass: true, actual: best.text };
  }
  if (check.range) {
    const [pattern, least, most] = check.range;
    const numbers = seen.map((s) => s.text.match(new RegExp(pattern))).map((m) => (m ? Number(m[1]) : null));
    const wrong = numbers.findIndex((n) => n === null || n < least || n > most);
    return { pass: wrong < 0, actual: wrong < 0 ? last : seen[wrong].text || 'an empty display' };
  }
  if (check.where) {
    const lit = seen.filter((s) => s.side);
    const right = lit.filter((s) => s.side === check.where).length;
    const count = {};
    for (const { side } of lit) count[side] = (count[side] ?? 0) + 1;
    const most = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
    // A short moment on the way to the right place is fine.
    return { pass: lit.length > 0 && right >= lit.length * 0.8, actual: most ? `text mostly at: ${most}` : 'an empty display' };
  }
  if (check.said) {
    const heard = spoken.filter(inside).map((s) => s.text).join(' ');
    return { pass: check.said.every((word) => has(heard, word)), actual: heard || 'nothing was said' };
  }
  return { pass: true, actual: last };
}
