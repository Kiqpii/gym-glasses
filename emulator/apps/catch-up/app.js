// Turns a rush of text into one line at a time, slow enough to read.
const MS_PER_WORD = 330; // about 180 words a minute
const SHORTEST_MS = 1200;
const KEEP = 200;
const MOST_WORDS = 12; // on the display at once
const SOUND = /^[\s[(*]*(?:music|applause|laughter|laughs|noise|silence|blank_audio|inaudible)[\s\])*]*$/i;
const HESITATION = /^(?:(?:u[mh]+|hmm+|m+|ah+|e[rh]+m?)[\s.,!\u2026]*)+$/i;

/** Cuts a long sentence into parts, at a comma or a joining word if there is one. */
function inParts(text) {
  let words = text.trim().split(/\s+/);
  const parts = [];
  while (words.length > MOST_WORDS) {
    const even = Math.ceil(words.length / Math.ceil(words.length / MOST_WORDS));
    let cut = even;
    let best = Infinity;
    for (let i = 4; i <= Math.min(MOST_WORDS, words.length - 2); i += 1) {
      const natural = /[,;:]$/.test(words[i - 1]) ? 0 : /^(?:and|but|or|because|so|that|when|if|before|after|with)$/i.test(words[i]) ? 2 : 6;
      const cost = natural + Math.abs(i - even);
      if (cost < best) { best = cost; cut = i; }
    }
    parts.push(words.slice(0, cut).join(' '));
    words = words.slice(cut);
  }
  return [...parts, words.join(' ')];
}

export default function (glasses) {
  const { display, button, speech, timers } = glasses;
  let lines = [];
  let at = -1; // the line on the display
  let stopTimer = null;
  let lastText = '';

  const waiting = () => lines.length - 1 - at;

  function draw() {
    display.clear();
    if (at < 0) {
      display.textBox('Waiting for speech', 40, 80, 176, 96, { size: 28, color: '#a0a0a0' });
    } else {
      display.textBox(lines[at], 28, 60, 200, 112, { size: 32 });
      const behind = waiting() > 0;
      display.textBox(behind ? `${waiting()} waiting` : 'Up to date', 58, 180, 140, 32, { size: 22, color: behind ? '#ffd400' : '#53e08a' });
    }
    display.show();
  }

  /** Shows a line, and after its reading time the next one if there is one. */
  function show(index) {
    at = index;
    stopTimer?.();
    stopTimer = null;
    draw();
    if (at < 0) return;
    const words = lines[at].split(/\s+/).length;
    stopTimer = timers.after(Math.max(SHORTEST_MS, words * MS_PER_WORD), () => {
      stopTimer = null;
      if (waiting() > 0) show(at + 1);
    });
  }

  speech.onText((text) => {
    if (!/[\p{L}\p{N}]/u.test(text) || SOUND.test(text) || HESITATION.test(text.trim())) return;
    if (text.trim() === lastText) return; // said twice, or heard twice
    lastText = text.trim();
    lines.push(...inParts(text));
    while (lines.length > KEEP && at > 0) { lines.shift(); at -= 1; }
    // No timer: the current line has been read, so go on at once.
    if (stopTimer) draw();
    else show(at + 1);
  });
  button.onSingle(() => { if (waiting() > 0) show(at + 1); });
  button.onDouble(() => { if (at > 0) show(at - 1); });
  button.onLong(() => { if (waiting() > 0) show(lines.length - 1); });
  draw();
}
