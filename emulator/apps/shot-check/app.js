// Checks a picture for blur, darkness and glare the moment it is taken.
//
// Some cameras are always a bit soft. So a picture is compared with the sharpest one
// of the last seconds. The limits were chosen on half of 21 real recordings, with
// pictures judged by eye. On the other half this made 2 mistakes in 47 pictures, one
// fixed limit (BLURRED) made 8.
const RECENT_MS = 3000;
const ENOUGH = 3;       // earlier pictures needed to compare
const MAYBE = 0.48;     // sharper than this is fine
const WORSE = 0.1;      // more blurred than the sharpest recent picture
const SURELY = 0.65;    // blurred, whatever came before
const BLURRED = 0.5;    // without earlier pictures. Measured on 36 photos
const DARK = 45;
const GLARE = 0.25;

/** 0 is sharp, 1 is blurred: how little changes if the picture is blurred again. */
function blurScore(grey, width, height, step) {
  let before = 0;
  let lost = 0;
  for (let y = 5; y < height - 5; y += 3) {
    for (let x = 5; x < width - 5; x += 1) {
      const i = y * width + x;
      const difference = Math.abs(grey[i] - grey[i - step]);
      const afterBlur = Math.abs(grey[i + 4 * step] - grey[i - 5 * step]) / 9;
      before += difference;
      lost += Math.max(0, difference - afterBlur);
    }
  }
  return before ? 1 - lost / before : 1;
}

/** Grey values, and how blurred they are. */
function measure(picture) {
  const { data, width, height } = picture.pixels();
  const grey = new Uint8Array(width * height);
  let sum = 0;
  let white = 0;
  for (let i = 0; i < grey.length; i += 1) {
    const value = 0.3 * data[i * 4] + 0.59 * data[i * 4 + 1] + 0.11 * data[i * 4 + 2];
    grey[i] = value;
    sum += value;
    if (value > 248) white += 1;
  }
  // The worst direction counts: moving the head blurs only one of them.
  const blur = Math.max(blurScore(grey, width, height, 1), blurScore(grey, width, height, width));
  return { blur, light: sum / grey.length, glare: white / grey.length };
}

function examine({ blur, light, glare }, recent) {
  const blurred = recent.length < ENOUGH ? blur > BLURRED
    : blur > SURELY || (blur > MAYBE && blur - Math.min(...recent.map((r) => r.blur)) > WORSE);
  if (light < DARK) return { good: false, reason: 'Too dark', advice: 'Find more light' };
  if (glare > GLARE) return { good: false, reason: 'Too bright', advice: 'Turn from the light' };
  if (blurred) return { good: false, reason: 'Blurred', advice: 'Hold your head still' };
  return { good: true, reason: 'Sharp and clear', advice: '' };
}

export default function (glasses) {
  const { display, button, camera, log } = glasses;
  let kept = 0;
  let taken = 0;
  let last = null;
  let recent = []; // blur of the pictures of the last seconds

  function draw(message) {
    display.clear();
    if (message) {
      display.textBox(message, 36, 72, 184, 112, { size: 28 });
    } else {
      display.textBox(last.good ? 'KEEP' : 'RETAKE', 36, 56, 184, 60, { size: 46, color: last.good ? '#53e08a' : '#ff5a4d' });
      display.textBox(last.reason, 36, 118, 184, 38, { size: 28 });
      display.textBox(last.advice, 44, 158, 168, 38, { size: 20, color: '#ffd400' });
    }
    display.show();
  }

  camera.onFrame((picture) => {
    const now = Date.now();
    const { blur, light } = measure(picture);
    recent = recent.filter((r) => now - r.at < RECENT_MS);
    if (light >= DARK) recent.push({ at: now, blur }); // a dark picture says nothing about sharpness
  });

  button.onSingle(async () => {
    try {
      const picture = await camera.capture();
      last = examine(measure(picture), recent.filter((r) => Date.now() - r.at < RECENT_MS));
    } catch (error) {
      draw(error.message);
      return;
    }
    taken += 1;
    if (last.good) kept += 1;
    log(`Picture ${taken}: ${last.reason}`);
    draw();
  });
  button.onDouble(() => {
    if (!last || last.good) return;
    kept += 1;
    last = { good: true, reason: 'Kept anyway', advice: '' };
    draw();
  });
  button.onLong(() => draw(`${kept} good of ${taken} taken`));
  draw('Press to take a picture');
}
