// Finds questions in captions, also without a question mark: speech
// recognition often leaves it out.
const VERB = "(?:is|are|was|were|do|does|did|can|could|will|would|shall|should|have|has|had|may|might|isn'?t|aren'?t|don'?t|doesn'?t|didn'?t|can'?t|won'?t|wouldn'?t)";
const PATTERNS = [
  /\?\s*$/,
  new RegExp(`^(?:who|what|when|where|why|how|which|whose)(?:'s|'re|'d)?\\s+(?:\\w+\\s+)?${VERB}\\b`, 'i'), // what time is
  /^(?:who|what|where|how|when)'?s\b/i,
  /^(?:how|what) (?:about|many|much|long|old|far|time|kind)\b/i,
  /^who (?:wants|needs|has|else)\b/i,
  new RegExp(`^${VERB}\\s+(?:you|we|i|they|he|she|it|there|this|that|these|those|the|your|my|our|anyone|anybody|someone)\\b`, 'i'),
  /(?:,\s*right|\sisn'?t it|\saren'?t you|\sdon'?t you|\sokay with you)[.!]?$/i,
];
const FILLER = /^(?:(?:and|or|so|but|hey|ok|okay|well|oh|um|uh|now|then|sorry|excuse me)[,\s]+)+/i;
const NOT_A_QUESTION = /^(?:all right|that'?s right|yes|yeah|no)\b/i;

const HESITATION = /(?:^|[,\s]+)(?:u[mh]+|e[rh]+m?|hmm+)\b[,.]*(?=\s|$)/gi;
// "It was so cold, you know?" is a habit of speech. "How much do you know?" is a question.
const YOU_KNOW = /(?:^|,\s*)(?:if )?you know(?: what i(?:'m saying| mean))?\s*\?+$/i;
// "When I was young", "what he wants": no question, only a part of a sentence.
const TELLING = /^(?:who|what|when|where|why|how|which) (?:i|you|he|she|it|we|they)\b/i;
// "Do it like this", "Have a seat"
const COMMAND = /^(?:do (?:it|this|that|these|those|the|your|my|our)|have (?:it|this|that|the|your|some)|will you please)\b/i;

function asks(plain) {
  return !NOT_A_QUESTION.test(plain) && !TELLING.test(plain) && !COMMAND.test(plain) && PATTERNS.some((pattern) => pattern.test(plain));
}

function isQuestion(text) {
  const plain = text.trim().replace(/\u2019/g, "'").replace(HESITATION, '').replace(FILLER, '').replace(YOU_KNOW, '').trim();
  if (/\?["')]*$/.test(plain) || asks(plain)) return true;
  // The question can come after a comma: "Anna, can you pass me the bread"
  const comma = plain.indexOf(',');
  if (comma < 0 || /^(?:if|when|because|although|while)\b/i.test(plain)) return false;
  return plain.slice(comma + 1).split(',').some((part) => asks(part.trim().replace(FILLER, '')));
}

export default function (glasses) {
  const { display, button, speech, timers } = glasses;
  let open = [];     // questions waiting for an answer, oldest first
  let answered = [];
  let latest = '';   // the last thing that was no question
  let flash = false;

  function draw() {
    display.clear();
    if (flash) display.circle(128, 128, 122, { color: '#ffd400', lineWidth: 8 });
    if (open.length) {
      const several = open.length > 1;
      display.textBox(open[0], 32, 50, 192, several ? 72 : 106, { size: 32, color: '#ffd400' });
      if (several) { // the newest one is what people wait for now
        display.textBox(open.at(-1), 36, 124, 184, 42, { size: 22 });
        display.textBox(`+${open.length - 1} more`, 68, 166, 120, 24, { size: 20, color: '#a0a0a0' });
      }
    } else {
      display.textBox('No open question', 48, 76, 160, 72, { size: 26, color: '#a0a0a0' });
    }
    if (latest) display.textBox(latest, 56, 190, 144, 30, { size: 16, color: '#a0a0a0' });
    display.show();
  }

  speech.onText((text) => {
    if (isQuestion(text)) {
      open.push(text);
      flash = true;
      timers.after(600, () => { flash = false; draw(); });
    } else latest = text;
    draw();
  });
  button.onSingle(() => {
    if (open.length) answered = [...answered, open.shift()].slice(-20);
    draw();
  });
  button.onDouble(() => {
    if (answered.length) open.unshift(answered.pop());
    draw();
  });
  button.onLong(() => { open = []; answered = []; latest = ''; draw(); });
  draw();
}
