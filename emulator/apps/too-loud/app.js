// Judges the background noise: the quiet moments between words, not the words.
const PIECES = 40; // about 4 seconds
const GOOD_BELOW = 0.02;
const LOUD_FROM = 0.08;

export default function (glasses) {
  const { display, button, microphone, speaker, timers } = glasses;
  const recent = [];
  let spots = []; // background noise of each remembered place

  /** The level that a fifth of the pieces stay below. */
  const background = () => recent.toSorted((a, b) => a - b)[Math.floor(recent.length * 0.2)];
  const ready = () => recent.length >= PIECES / 2;

  function verdict() {
    const noise = background();
    if (noise < GOOD_BELOW) return { text: 'GOOD', advice: 'Captions should work', color: '#53e08a' };
    if (noise < LOUD_FROM) return { text: 'MOVE CLOSER', advice: 'Sit near the speaker', color: '#ffd400' };
    return { text: 'TOO LOUD', advice: 'Try another spot', color: '#ff5a4d' };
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
      display.textBox(advice, 40, 136, 176, 32, { size: 22 });
      if (spots.length) display.textBox(compare(), 48, 172, 160, 32, { size: 20, color: '#4da3ff' });
    }
    display.show();
  }

  microphone.onAudio(({ loudness }) => {
    recent.push(loudness);
    if (recent.length > PIECES) recent.shift();
  });
  button.onSingle(() => {
    if (ready()) spots.push(background());
    draw();
  });
  button.onDouble(() => { spots = []; draw(); });
  button.onLong(() => {
    if (ready()) speaker.speak(`${verdict().text.toLowerCase()}. ${verdict().advice}. ${compare()}`);
  });
  timers.every(500, draw);
  draw();
}
