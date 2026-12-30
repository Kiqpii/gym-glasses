// "What?" makes people repeat everything. This asks for the missing part only.
const LAST_WORDS = 3;

const WORDINGS = [
  (heard) => `I heard "${lastWords(heard)}". What came before that?`,
  (heard) => `Did you say: ${heard}?`,
  (heard) => `I got "${firstWords(heard)}", and then I lost you.`,
  () => 'I missed that. Can you say it in other words?',
];
const FACE_ME = 'Could you face me, please? That helps me to understand you.';

const words = (text) => text.replace(/[.!?,;:\s]+$/, '').split(/\s+/);
const lastWords = (text) => words(text).slice(-LAST_WORDS).join(' ');
const firstWords = (text) => words(text).slice(0, LAST_WORDS).join(' ');

export default function (glasses) {
  const { display, button, speech, speaker } = glasses;
  let heard = '';
  let wording = 0;
  let speaking = false;

  const sentence = () => (heard ? WORDINGS[wording](words(heard).join(' ')) : WORDINGS.at(-1)());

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
    heard = text;
    wording = 0;
    draw();
  });
  button.onSingle(() => say(sentence()));
  button.onDouble(() => {
    if (speaking || !heard) return;
    wording = (wording + 1) % WORDINGS.length;
    draw();
  });
  button.onLong(() => say(FACE_ME));
  draw();
}
