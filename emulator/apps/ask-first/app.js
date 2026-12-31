// No photo without a clear yes. Silence is a no, and a no that comes late still deletes the photo.
const QUESTION = 'I would like to take a photo. Is that okay?';
const ANSWER_TIME = 12;  // seconds to wait for an answer: the text of a voice can come 5 seconds late
const REGRET_TIME = 12;  // seconds after the photo in which a no still deletes it
const LONGEST_YES = 8;   // words. A yes inside a long story is not meant for the wearer.

// Without accents and capitals. English, French, Polish, Arabic.
const FRIENDLY = [ // these sound like a no, but are a yes
  'no problem', 'no worries', 'dont mind', 'do not mind', 'why not', 'dont worry',
  'pas de probleme', 'pas de souci', 'aucun probleme', 'pourquoi pas',
  'nie ma problemu', 'nie ma sprawy', 'czemu nie', 'nie przeszkadza',
  'لا مشكله', 'لا مانع', 'لا باس', 'ما في مشكله',
];
const NO = [
  'no', 'nope', 'nah', 'not', 'dont', 'cant', 'cannot', 'never', 'stop', 'rather', 'wait', 'delete',
  'non', 'pas', 'arrete', 'arretez', 'jamais',
  'nie', 'przestan', 'usun',
  'لا', 'كلا', 'توقف', 'مش', 'ممنوع', 'احذف',
];
const YES = [
  'yes', 'yeah', 'yep', 'sure', 'ok', 'okay', 'fine', 'alright', 'all right', 'of course', 'go ahead', 'go for it', 'certainly', 'absolutely',
  'oui', 'ouais', 'daccord', 'bien sur', 'vas y', 'allez y', 'volontiers',
  'tak', 'jasne', 'pewnie', 'dobrze', 'okej', 'prosze', 'oczywiscie',
  'نعم', 'ايوه', 'ايوا', 'طبعا', 'اكيد', 'تفضل', 'تفضلي', 'موافق', 'حسنا',
];

/** Lowercase words with one space around each: " im fine ". */
function simple(text) {
  const plain = text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC')
    .replace(/['’]/g, '').replace(/ł/g, 'l').replace(/ة/g, 'ه')
    .replace(/n't\b/g, 'nt').replace(/\b(did|is|are|was|would|could|can|wo)nt\b/g, '$1 not')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return ` ${plain} `;
}
const contains = (words, list) => list.some((one) => words.includes(` ${one} `));

/** 'yes', 'no', or null if it is not a clear answer. */
function answerIn(text) {
  let words = simple(text);
  const isOwnVoice = words.trim().includes(' ') && simple(QUESTION).includes(words);
  if (isOwnVoice) return null;
  const friendly = contains(words, FRIENDLY);
  for (const one of FRIENDLY) words = words.replaceAll(` ${one} `, ' ');
  if (contains(words, NO)) return 'no';
  const isQuestion = /[?؟]\s*$/.test(text);
  const isShort = words.trim().split(' ').length <= LONGEST_YES;
  return !isQuestion && isShort && (friendly || contains(words, YES)) ? 'yes' : null;
}

export default function (glasses) {
  const { display, button, camera, speaker, speech, timers } = glasses;
  let photos = [];
  let state = 'off';    // off, asking, counting, regret (photo taken, a no still deletes it)
  let round = 0;        // one more for every change of state, so that old waiting parts stop

  function draw(title, color, detail = '') {
    display.clear();
    display.textBox(title, 36, 60, 184, 80, { size: 38, color });
    display.textBox(detail, 40, 142, 176, 32, { size: 22 });
    display.textBox(photos.length === 1 ? '1 photo' : `${photos.length} photos`, 64, 180, 128, 30, { size: 20, color: '#a0a0a0' });
    display.show();
  }
  /** Goes to another state. The function it returns says whether it is still that one. */
  function enter(next) {
    state = next;
    round += 1;
    const mine = round;
    return () => mine === round;
  }
  function idle(detail = 'Press to ask') {
    enter('off');
    draw('CAMERA OFF', '#53e08a', detail);
  }

  async function ask() {
    const current = enter('asking');
    draw('ASKING', '#ffd400', 'Press if they nod');
    await Promise.all([speaker.speak(QUESTION), timers.wait(2000)]);
    await timers.wait(ANSWER_TIME * 1000);
    if (current()) idle('No answer, no photo');
  }

  async function takePhoto() {
    const current = enter('counting');
    speaker.stop();
    for (const left of [3, 2, 1]) {
      draw(`Photo in ${left}`, '#ff5a4d', 'Double: cancel');
      await timers.wait(1000);
      if (!current()) return;
    }
    try {
      const photo = await camera.capture();
      if (!current()) return;
      photos.push(photo);
    } catch (error) {
      if (current()) idle(error.message);
      return;
    }
    const still = enter('regret');
    draw('PHOTO TAKEN', '#ffd400', 'No = delete it');
    speaker.speak('Photo taken. Thank you.');
    await timers.wait(REGRET_TIME * 1000);
    if (still()) idle();
  }

  function refuse(reason) {
    const taken = state === 'regret';
    if (taken) photos.pop();
    speaker.stop();
    idle(reason);
    speaker.speak(taken ? 'The photo was deleted.' : 'No photo was taken.');
  }

  speech.onText((text) => {
    if (state === 'off') return;
    const answer = answerIn(text);
    if (answer === 'no') refuse('They said no');
    else if (answer === 'yes' && state === 'asking') takePhoto();
  });
  button.onSingle(() => {
    if (state === 'asking') takePhoto(); // the wearer saw them agree
    else if (state !== 'counting') ask();
  });
  button.onDouble(() => {
    if (state === 'asking' || state === 'counting') refuse('Cancelled');
    else idle(photos.pop() ? 'Last one deleted' : 'No photos');
  });
  button.onLong(() => {
    if (state === 'asking' || state === 'counting') return;
    photos = [];
    idle('All deleted');
  });
  idle();
}
