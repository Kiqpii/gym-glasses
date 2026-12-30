// A light that is only green while new pictures and sound really arrive.
const LATE_MS = 4000; // slower than the slowest camera setting
const CHANGED = 0.12; // average change of brightness (0 to 255) between two live pictures. Frozen ones: up to 0.08. Dark, calm ones: above 0.17.

export default function (glasses) {
  const { display, button, camera, microphone, speaker, timers } = glasses;
  const started = Date.now();
  let lastPicture = null; // when a picture came that differed from the one before
  let lastSound = null;   // stays empty for a video without sound: that is no failure
  let before = null;      // some points of the last picture
  let changes = 0;        // changed pictures in a row
  let stopped = null;     // 'Picture' or 'Sound'
  let stops = 0;
  let warnings = true;

  camera.onFrame((picture) => {
    // A frozen camera repeats the same picture. A live one never does. Compressed
    // video refreshes a frozen picture now and then, so one change alone is no sign of life.
    const { data } = picture.pixels();
    const now = new Uint8Array(Math.ceil(data.length / 148));
    let sum = 0;
    for (let i = 0; i < now.length; i += 1) {
      now[i] = data[i * 148];
      if (before) sum += Math.abs(now[i] - before[i]);
    }
    const first = before?.length !== now.length;
    changes = first || sum / now.length > CHANGED ? changes + 1 : 0;
    before = now;
    if (first || changes >= 2) lastPicture = Date.now();
  });
  microphone.onAudio(({ loudness }) => { if (loudness > 0) lastSound = Date.now(); });

  const seconds = (since) => Math.floor((Date.now() - since) / 1000);
  const late = (since) => Date.now() - since > LATE_MS;

  function sentence() {
    if (stopped === 'Picture') return `The picture stopped ${seconds(lastPicture ?? started)} seconds ago.`;
    if (stopped === 'Sound') return `The sound stopped ${seconds(lastSound)} seconds ago.`;
    return lastPicture ? 'Picture and glasses are working.' : 'Waiting for the first picture.';
  }

  function check() {
    const already = stopped;
    if (late(lastPicture ?? started)) stopped = 'Picture';
    else if (lastSound && late(lastSound)) stopped = 'Sound';
    else stopped = null;
    if (stopped && !already) {
      stops += 1;
      if (warnings) speaker.speak(sentence());
    }
    draw();
  }

  function draw() {
    const color = stopped ? '#ff5a4d' : lastPicture ? '#53e08a' : '#ffd400';
    display.clear();
    display.circle(128, 64, 18, { color, fill: true });
    display.textBox(stopped ? 'STOPPED' : lastPicture ? 'LIVE' : 'Waiting', 32, 88, 192, 50, { size: 40, color });
    if (stopped) display.textBox(`${stopped} ${seconds(stopped === 'Sound' ? lastSound : lastPicture ?? started)} s ago`, 36, 138, 184, 32, { size: 24 });
    display.textBox(`${stops === 1 ? '1 stop' : `${stops} stops`}${warnings ? '' : ', silent'}`, 58, 176, 140, 30, { size: 20, color: '#a0a0a0' });
    display.show();
  }

  button.onSingle(() => { speaker.speak(sentence()); });
  button.onDouble(() => { stops = 0; draw(); });
  button.onLong(() => { warnings = !warnings; draw(); });
  timers.every(500, check);
  draw();
}
