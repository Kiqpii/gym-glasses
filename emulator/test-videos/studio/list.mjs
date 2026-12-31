// Writes clips.json, which the "Test videos" menu reads: node list.mjs <work> <clips folder>
// It turns "after line 2" into real seconds, using only the sound track. No app is run for this.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { CLIPS } from './script.mjs';

const [work, out] = process.argv.slice(2);
const round = (n) => Math.round(n * 100) / 100;
const list = CLIPS.map((clip) => {
  const { times } = JSON.parse(readFileSync(join(work, 'sound', `${clip.id}.json`)));
  const moment = ({ at, after, plus = 0 }) => round(after === undefined ? at : times[after][1] + plus);
  if (!existsSync(join(out, `${clip.id}.webm`))) console.log('missing', clip.id);
  return {
    id: clip.id,
    app: clip.app ?? clip.id.slice(0, -2),
    letter: clip.id.at(-1).toUpperCase(),
    title: clip.title,
    hard: clip.hard,
    seconds: clip.seconds,
    lines: (clip.lines ?? []).map(({ id, say }) => ({ from: round(times[id][0]), until: round(times[id][1]), say })),
    presses: (clip.presses ?? []).map((p) => ({ kind: p.kind, at: moment(p) })),
    ai: clip.ai ?? [],
    checks: clip.checks.map(({ after, plus, within, from, until, ...want }) => {
      const start = after === undefined ? from : moment({ after, plus });
      return { from: start, until: round(after === undefined ? until : start + within), ...want };
    }),
  };
});
writeFileSync(join(out, 'clips.json'), `[\n${list.map((c) => JSON.stringify(c)).join(',\n')}\n]\n`);
