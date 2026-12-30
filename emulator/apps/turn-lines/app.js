// Shows each spoken turn apart. The newest one that was not yours is large.
const KEEP = 20;
const MOST_WORDS = 22; // more cannot be read at a glance
const SOUND = /^[\s[(*]*(?:music|applause|laughter|laughs|noise|silence|blank_audio|inaudible)[\s\])*]*$/i;
// "Mm-hmm" must not push away what somebody said, unless it answers a question.
const SMALL_TALK = /^(?:(?:mm+[- ]?hmm*|m+|hmm+|u[mh]+|uh[- ]huh|ah+|oh|yeah|yep|right|okay|ok|i see)[\s.,!\u2026]*)+$/i;
const HESITATION = /^(?:(?:u[mh]+|hmm+|m+|ah+|e[rh]+m?)[\s.,!\u2026]*)+$/i;

/** The end of a long turn: that is the part being answered. */
function short(text) {
  const words = text.trim().split(/\s+/);
  return words.length <= MOST_WORDS ? words.join(' ') : `\u2026${words.slice(-MOST_WORDS).join(' ')}`;
}

export default function (glasses) {
  const { display, button, speech } = glasses;
  let turns = []; // { text, mine, small }, newest last

  function draw() {
    const others = turns.filter((turn) => !turn.mine && !turn.small);
    const newest = others.at(-1);
    const before = others.at(-2);
    const last = turns.at(-1);

    display.clear();
    if (!last) display.textBox('Waiting for someone to talk', 40, 80, 176, 96, { size: 28, color: '#a0a0a0' });
    if (before) {
      display.textBox(short(before.text), 48, 40, 160, 44, { size: 20, color: '#a0a0a0' });
      display.line(78, 90, 178, 90, { color: '#606060' });
    }
    if (newest) display.textBox(short(newest.text), 32, 96, 192, 90, { size: 30 });
    if (last?.mine) display.textBox(`Me: ${last.text}`, 56, 192, 144, 26, { size: 16, color: '#4da3ff' });
    display.show();
  }

  speech.onText((text) => {
    if (!/[\p{L}\p{N}]/u.test(text) || SOUND.test(text)) return;
    const answers = /\?\s*$/.test(turns.at(-1)?.text ?? '') && !HESITATION.test(text);
    const small = SMALL_TALK.test(text) && turns.length > 0 && !answers;
    turns = [...turns, { text, mine: false, small }].slice(-KEEP);
    draw();
  });
  button.onSingle(() => {
    if (turns.length) turns.at(-1).mine = true;
    draw();
  });
  button.onDouble(() => {
    const marked = turns.findLast((turn) => turn.mine);
    if (marked) marked.mine = false;
    draw();
  });
  button.onLong(() => { turns = []; draw(); });
  draw();
}
