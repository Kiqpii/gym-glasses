// "What?" makes people repeat everything. This asks for the missing part only.
const QUOTED_WORDS = 3;

const WORDINGS = {
  end: (heard) => `I heard "${lastWords(heard)}". What came after that?`,
  start: (heard) => `I heard "${lastWords(heard)}". What came before that?`,
  check: (heard) => `Did you say: ${heard}?`,
  lost: (heard) => `I got "${firstWords(heard)}", and then I lost you.`,
  again: () => 'I missed that. Can you say it in other words?',
};
const FACE_ME = 'Could you face me, please? That helps me to understand you.';

const FILLERS = /(?:^|[,\s]+)(?:u[mh]+|e[rh]+m?|hmm+)\b[,.]*(?=\s|$)/gi;
const EDGES = /^[\s.\u2026\u2014\u2013,-]+|[\s.!?,;:\u2026\u2014\u2013-]+$/g;
const plain = (text) => text.replace(FILLERS, '').replace(EDGES, '');
const lastWords = (text) => text.split(/\s+/).slice(-QUOTED_WORDS).join(' ');
const firstWords = (text) => text.split(/\s+/).slice(0, QUOTED_WORDS).join(' ');

// No sentence ends with these words, whatever the punctuation says.
const NEVER_LAST = /\b(?:the|a|an|my|your|our|their|and|or|but|because|if|than|of|at|from|very|really|would|could|should|will|must|is|are|was|were|the next|i|we|they|he|she|(?:quarter|half|ten|twenty|five) (?:past|to)|next to|going to|want to|need to|have to)$/i;
// These can be last ("Come in."), so they count only without a full stop.
const RARELY_LAST = /\b(?:to|in|on|with|for|about|by|that|can|not|so|when|where|what|who|how|has|had|have|be|his|her|this|these|into|until|before|after|past)$/i;
// "And then your sister called": something came before.
const NEVER_FIRST = /^(?:and|then|or|because|which|than|of)\b/i;

/** Which part is missing: 'end', 'start', or null when it sounds complete. */
function missingPart(text) {
  const raw = text.trim();
  const said = plain(raw);
  if (/(?:\.{2,}|[\u2026\u2014\u2013-])$/.test(raw)) return 'end';
  if (!/\?$/.test(raw) && NEVER_LAST.test(said)) return 'end';
  if (!/[.!?]$/.test(raw) && RARELY_LAST.test(said)) return 'end';
  if (/^(?:\.{2,}|[\u2026\u2014\u2013-])/.test(raw) || NEVER_FIRST.test(said)) return 'start';
  return said.split(/\s+/).length <= 2 ? 'start' : null; // a loose word or two
}

const PIECES = 100; // of 0.1 second
const middle = (list) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)];

/**
 * Did a loud noise start just as somebody stopped talking? Then the end was drowned, however complete the words look.
 * A voice goes up and down all the time; a horn, a drill or an engine stays at one level.
 * sound: the loudness of the last seconds, a value for every 0.1 second.
 */
function endDrowned(sound) {
  const quiet = sound.toSorted((a, b) => a - b)[Math.floor(sound.length * 0.15)];
  const isLoud = (x) => x > quiet * 3 && x > 0.01;
  for (let end = sound.length; end > 0; end -= 1) {
    if (!isLoud(sound[end - 1])) continue;
    let start = end - 1;
    while (start > 0 && Math.abs(sound[start - 1] / sound[start] - 1) < 0.2) start -= 1;
    if (end - start < 5) {
      if (end - start === 1 && end < sound.length && !isLoud(sound[end])) continue; // the noise dying away
      return false; // a voice came last
    }
    const before = sound.slice(Math.max(0, start - 15), start).filter(isLoud);
    return before.length >= 4 && sound.slice(Math.max(0, start - 8), start).some(isLoud) && sound[start] > middle(before);
  }
  return false;
}

/** The best question first. */
function wordingsFor(text, drowned) {
  const missing = drowned ? 'end' : missingPart(text);
  if (missing === 'end') return ['end', 'lost', 'check', 'again'];
  if (missing === 'start') return ['start', 'check', 'lost', 'again'];
  return ['check', 'start', 'lost', 'again'];
}

export default function (glasses) {
  const { display, button, speech, speaker, microphone } = glasses;
  let sound = [];
  let raw = '';
  let since = Infinity; // pieces of sound since the last sentence
  let heard = '';
  let wordings = ['again'];
  let wording = 0;
  let speaking = false;

  const sentence = () => WORDINGS[wordings[wording]](heard);

  function draw(text = sentence()) {
    display.clear();
    display.textBox(heard ? `Heard: ${heard}` : 'Nothing heard yet', 52, 38, 152, 42, { size: 18, color: '#a0a0a0' });
    display.textBox(text, 28, 84, 200, 96, { size: 26, color: speaking ? '#53e08a' : '#ffffff' });
    display.textBox(speaking ? 'Speaking' : 'Press to say it', 56, 186, 144, 28, { size: 20, color: '#ffd400' });
    display.show();
  }

  async function say(text) {
    if (speaking) return;
    speaking = true;
    draw(text);
    await speaker.speak(text);
    speaking = false;
    draw();
  }

  speech.onText((text) => {
    if (speaking) return; // the glasses hear their own voice too
    if (!plain(text)) return; // only "um"
    heard = plain(text);
    raw = text;
    since = 0;
    wordings = wordingsFor(text, endDrowned(sound));
    wording = 0;
    draw();
  });
  microphone.onAudio(({ loudness }) => {
    if (speaking) { sound = []; since = Infinity; return; }
    sound.push(loudness);
    if (sound.length > PIECES) sound.shift();
    since += 1;
    // The words can be here before the noise is long enough to know it.
    if (since > 12 || wording || wordings[0] === 'end' || !endDrowned(sound)) return;
    wordings = wordingsFor(raw, true);
    draw();
  });
  button.onSingle(() => say(sentence()));
  button.onDouble(() => {
    if (speaking || !heard) return;
    wording = (wording + 1) % wordings.length;
    draw();
  });
  button.onLong(() => say(FACE_ME));
  draw();
}
