// Two pictures, two answers: only trust an answer that comes back the same.
const QUESTION = 'What is the main object in the middle? Answer with its name, and the brand or number on it if you can read it, in at most 5 words. '
  + 'If you are not sure, answer only: unsure. If it is medicine, answer only: medicine, ask a pharmacist. Never say whether something is safe to eat.';
const SMALL_WORDS = new Set(['a', 'an', 'the', 'of', 'with', 'and', 'it', 'is', 'in', 'on', 'this']);

const wordsOf = (text) => new Set((text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => !SMALL_WORDS.has(w)));

/** The same: at least half of all words are shared, and every number is. */
function agree(first, second) {
  const a = wordsOf(first);
  const b = wordsOf(second);
  const all = [...new Set([...a, ...b])];
  const shared = all.filter((w) => a.has(w) && b.has(w));
  const numbersMatch = all.every((w) => !/\d/.test(w) || shared.includes(w));
  return numbersMatch && all.length > 0 && shared.length / all.length >= 0.5;
}

export default function (glasses) {
  const { display, button, camera, ai, speaker } = glasses;
  let answers = [];
  let busy = false;
  let problem = '';

  function verdict() {
    if (answers.length < 2) return null;
    if (answers.some((a) => /\bunsure\b/i.test(a))) return { text: 'UNSURE', color: '#ffd400' };
    return agree(...answers) ? { text: 'SAME', color: '#53e08a' } : { text: 'DIFFERENT', color: '#ff5a4d' };
  }

  function draw() {
    const result = verdict();
    display.clear();
    if (problem) display.textBox(problem, 32, 56, 192, 144, { size: 24, color: '#ffd400' });
    else if (busy) display.textBox('Looking...', 32, 90, 192, 76, { size: 32 });
    else if (result) {
      display.textBox(result.text, 40, 44, 176, 44, { size: 34, color: result.color });
      display.textBox(`1: ${answers[0]}`, 30, 92, 196, 56, { size: 24 });
      display.textBox(`2: ${answers[1]}`, 36, 152, 184, 56, { size: 24 });
    } else if (answers.length) {
      display.textBox(answers[0], 30, 56, 196, 80, { size: 30 });
      display.textBox('Move a little, press again', 44, 144, 168, 60, { size: 22, color: '#ffd400' });
    } else display.textBox('Look at one thing and press', 36, 64, 184, 128, { size: 30 });
    display.show();
  }

  button.onSingle(async () => {
    if (busy) return;
    if (answers.length === 2) answers = [];
    problem = '';
    busy = true;
    draw();
    try {
      answers.push(await ai.ask(await camera.capture(), QUESTION, { maxWords: 8 }));
    } catch (error) {
      problem = error.message;
    }
    busy = false;
    draw();
  });
  button.onDouble(() => {
    const result = verdict();
    if (result) speaker.speak(`${result.text.toLowerCase()}. First: ${answers[0]}. Second: ${answers[1]}.`);
    else if (answers.length) speaker.speak(answers[0]);
  });
  button.onLong(() => {
    if (busy) return;
    answers = [];
    problem = '';
    draw();
  });
  draw();
}
