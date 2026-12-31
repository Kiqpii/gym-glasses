// Turns a rush of text into one line at a time, slow enough to read.
const MS_PER_WORD = 330; // about 180 words a minute
const MS_PER_WORD_BEHIND = 250; // a little faster when many lines wait
const MS_PER_SIGN = 120; // for languages without spaces
const SHORTEST_MS = 1200;
const KEEP = 200;
const MOST_WORDS = 12; // on the display at once
const MOST_LETTERS = 64;
const MOST_SIGNS = 20; // of a language without spaces
const NO_SPACES = /[\u0e00-\u0eff\u3040-\u30ff\u3400-\u9fff]/;

// "[Music]", "(door slams)", "*sighs*", "\u266a la la \u266a": sounds, not speech.
const SOUNDS = /\[[^\]]*\]|\*[^*]+\*|\u266a[^\u266a]*\u266a?/g;
const ONLY_SOUND = /^\s*(?:\([^)]*\)\s*)+$|^\s*(?:music|applause|laughter|laughs|noise|silence|blank_audio|inaudible)[\s.]*$/i;
const HESITATION = /^(?:(?:u[mh]+|h?e+u+h*|h+u*m+|m+|ah+|e+r*[hm]+|er+|\u00e4+h*m*|\u00f6+h*m*)[\s.,!\u2026]*)+$/i;
// "Thank you. Thank you. Thank you.": the recogniser got stuck.
const STUCK = /(?<!\S)(\S[^.!?]*[.!?]+)(?:\s+\1)+(?!\S)/gi;

// Good places to start a new line, and words that must not end one, in English,
// French, German, Spanish, Italian and Dutch.
const words = (list) => new RegExp(`^(?:${list.replace(/ /g, '|')})$`, 'i');
const JOINING = words('and but or because so that when if before after while until which who where then than et mais ou parce car si quand que qui donc puis avant und aber oder weil dass wenn denn y pero o porque cuando luego hasta e ma perch\u00e9 quando se che en maar of omdat dat als');
const SUBJECT = words('i you he she we they it there je tu il elle on nous vous ils elles ich du er sie wir ihr yo t\u00fa \u00e9l ella ik jij hij zij wij');
const OPEN = words("the a an of to at in on by for with from into my your his her our their its this these some any no very and but or so because if that when as is are was were be has have had will would can could not like than about up le la les l un une des de du au aux \u00e0 en dans sur pour par avec et ou que qui si ne mon ma mes son sa ses ce cette est a der die das dem den des ein eine einen einem einer zu zum zur am im in an auf mit von vom f\u00fcr und oder aber weil dass wenn ist noch nicht mein meine sein seine el los las un una unos unas del al por para con y o pero porque se te lo su sus mi mis es il lo gli i uno di da nel per che e het een van op met voor te mijn zijn niet");
const SHORTENED = words('dr mr mrs ms st prof no nr ca jan feb mar apr jun jul aug sept? oct nov dec');

/** How bad it is to start a new line between these two words. */
function cutCost(before, after) {
  const bare = before.replace(/[^\p{L}\p{N}']+$/u, '');
  if (/[.!?\u2026]["')]*$/.test(before) && !SHORTENED.test(bare) && !/^\p{Ll}/u.test(after)) return 0;
  if (/[,;:]$/.test(before)) return 2;
  if (SHORTENED.test(bare) || OPEN.test(bare)) return 30;
  if (JOINING.test(after)) return /\d/.test(before) && /^of$/i.test(after) ? 30 : 4;
  if (/^\d+$/.test(before) && /^\d/.test(after)) return 40; // a long number, said slowly
  if (/\d/.test(before) || /^[\d$\u00a3\u20ac]/.test(after)) return 12; // "10% off", "Room 12"
  if (SUBJECT.test(after)) return 6;
  return OPEN.test(after) ? 9 : 14; // "the old town | hall" is worst
}

/** Cuts a long sentence into lines, at the most natural places. */
function inParts(text) {
  // Without spaces: after a comma or full stop, or else anywhere.
  const all = text.trim().split(/\s+/).flatMap((word) => (word.length <= MOST_SIGNS || !NO_SPACES.test(word) ? [word]
    : word.match(/[^\u3001\u3002\uff0c\uff01\uff1f]+[\u3001\u3002\uff0c\uff01\uff1f]*/g).flatMap((w) => w.match(new RegExp(`.{1,${MOST_SIGNS}}`, 'gu')))));
  const wide = (line) => [...line].reduce((sum, letter) => sum + (NO_SPACES.test(letter) ? 2 : 1), 0);
  const fits = (from, to) => to - from <= MOST_WORDS && wide(all.slice(from, to).join(' ')) <= MOST_LETTERS;
  if (fits(0, all.length)) return [all.join(' ')];
  // best[i]: the cheapest way to cut the first i words into lines.
  const best = [{ cost: 0 }];
  for (let to = 1; to <= all.length; to += 1) {
    for (let from = to - 1; from >= 0 && (from === to - 1 || fits(from, to)); from -= 1) {
      const lonely = to - from < 3 && !NO_SPACES.test(all[from]) ? 9 : 0;
      const cost = best[from].cost + 5 + lonely + (to < all.length ? cutCost(all[to - 1], all[to]) : 0);
      if (!best[to] || cost < best[to].cost) best[to] = { cost, from };
    }
  }
  const lines = [];
  for (let to = all.length; to > 0; to = best[to].from) lines.unshift(all.slice(best[to].from, to).join(' '));
  return lines;
}

const plain = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}?]+/gu, ' ').replace(/^[ ?]+$/, '').trim();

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
      display.textBox(lines[at], 36, 56, 184, 120, { size: 32 });
      const behind = waiting() > 0;
      display.textBox(behind ? `${waiting()} waiting` : 'Up to date', 36, 178, 184, 30, { size: 22, color: behind ? '#ffd400' : '#53e08a' });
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
    const pace = waiting() > 4 ? MS_PER_WORD_BEHIND : MS_PER_WORD;
    const ms = lines[at].split(/\s+/).reduce((sum, word) => sum + (NO_SPACES.test(word) ? word.length * MS_PER_SIGN : pace), 0);
    stopTimer = timers.after(Math.max(SHORTEST_MS, ms), () => {
      stopTimer = null;
      if (waiting() > 0) show(at + 1);
    });
  }

  speech.onText((heard) => {
    const text = heard.replace(SOUNDS, ' ').replace(STUCK, '$1').trim();
    if (!plain(text) || ONLY_SOUND.test(text) || HESITATION.test(text)) return;
    if (plain(text) === lastText) return; // said twice, or heard twice
    lastText = plain(text);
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
