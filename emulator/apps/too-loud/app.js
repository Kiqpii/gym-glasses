// Judges the background noise: the quiet moments between words, not the words.
//
// The two limits are measured, not guessed. Real voices at normal loudness (0.06)
// were mixed with real places and with crowds of real voices, and the emulator's
// own captions were compared with what was said:
//   GOOD_BELOW  above this, 5 more words in 100 are wrong than without noise
//   LOUD_FROM   above this, 25 or more words in 100 are wrong
// Checked with other voices and noises, wrong words in 100 were: GOOD 9, MOVE CLOSER 16,
// TOO LOUD 75, and 5 without noise. These are averages: single places differ a lot.
const PIECES = 40; // about 4 seconds
const GOOD_BELOW = 0.02;
const LOUD_FROM = 0.035;
// Another microphone gives other numbers for the same place. So the wearer can teach
// the app a place where captions worked: up to a little above that is GOOD as well.
const A_LITTLE = 1.25;

// Close to a limit the answer would change every few seconds. So a new answer must hold
// for a while, unless the noise is clearly past the limit. On 17 real recordings this
// brought 14 changes of the answer down to 3.
const HOLD = 5; // checks, one every half second
const CLEARLY = 1.5;

const ANSWERS = [
  { text: 'GOOD', advice: 'Captions should work', color: '#53e08a' },
  { text: 'MOVE CLOSER', advice: 'Sit near the speaker', color: '#ffd400' },
  { text: 'TOO LOUD', advice: 'Try another spot', color: '#ff5a4d' },
];

export default async function (glasses) {
  const { display, button, microphone, speaker, storage, timers } = glasses;
  const recent = [];
  const spots = []; // background noise of each remembered place
  let learned = 0;  // background noise where captions worked, 0 = nothing taught
  let note = '';

  /** The level that a fifth of the pieces stay below. */
  const background = () => recent.toSorted((a, b) => a - b)[Math.floor(recent.length * 0.2)];
  const ready = () => recent.length >= PIECES / 2;
  const goodBelow = () => Math.max(GOOD_BELOW, learned * A_LITTLE);
  const loudFrom = () => goodBelow() * (LOUD_FROM / GOOD_BELOW);

  const levelOf = (noise) => (noise < goodBelow() ? 0 : noise < loudFrom() ? 1 : 2);
  let level = null; // the answer on the display
  let held = 0;
  const verdict = () => ANSWERS[level ??= levelOf(background())];

  function check() {
    if (ready()) {
      const now = levelOf(background());
      const clear = now > level ? levelOf(background() / CLEARLY) > level : levelOf(background() * CLEARLY) < level;
      held = level === null || now === level ? 0 : held + 1;
      if (level === null || (held && (clear || held >= HOLD))) { level = now; held = 0; }
    }
    draw();
  }

  /** 0 to 1. Every step to the right is the same number of times louder. */
  const barLength = (noise) => Math.min(1, Math.max(0.03, 1 + Math.log10(noise + 1e-6) / 3));

  function compare() {
    if (!spots.length) return '';
    const best = Math.min(...spots);
    if (background() < best * 0.8) return 'Quietest so far';
    if (background() > best * 1.25) return `Spot ${spots.indexOf(best) + 1} was quieter`;
    return `As quiet as spot ${spots.indexOf(best) + 1}`;
  }

  function draw() {
    display.clear();
    if (!ready()) {
      display.textBox('Listening...', 40, 90, 176, 76, { size: 30, color: '#a0a0a0' });
    } else {
      const { text, advice, color } = verdict();
      display.textBox(text, 32, 52, 192, 56, { size: 36, color });
      display.rect(48, 114, 160, 16, { color: '#a0a0a0' });
      display.rect(48, 114, 160 * barLength(background()), 16, { color, fill: true });
      const limit = 48 + 160 * barLength(goodBelow()); // GOOD is left of this line
      display.line(limit, 110, limit, 134, { color: '#ffffff', lineWidth: 3 });
      display.textBox(advice, 40, 136, 176, 32, { size: 22 });
      if (note || spots.length) display.textBox(note || compare(), 48, 172, 160, 32, { size: 20, color: '#4da3ff' });
    }
    display.show();
  }

  let stopNote = () => {};
  function tell(text) {
    note = text;
    stopNote();
    stopNote = timers.after(3000, () => { note = ''; draw(); });
    draw();
  }

  microphone.onAudio(({ loudness }) => {
    recent.push(loudness);
    if (recent.length > PIECES) recent.shift();
  });
  button.onSingle(() => {
    if (ready()) spots.push(background());
    draw();
  });
  button.onDouble(() => {
    if (!ready()) return;
    learned = learned ? 0 : background();
    level = null; // answer again with the new limit
    storage.set('learned', learned);
    tell(learned ? 'Learned: works here' : 'Forgot what I learned');
  });
  button.onLong(() => {
    if (ready()) speaker.speak(`${verdict().text.toLowerCase()}. ${verdict().advice}. ${compare()}`);
  });
  timers.every(500, check);
  draw();
  learned = await storage.get('learned', 0);
  level = null;
}
