// The simulated glasses camera: takes pictures from the video at the chosen
// size and speed, and delivers them late if a delay is set.
import { drawOn } from './canvas.js?v=fa18d77f';

const MAX_WAITING = 60;

export function createCamera(video, preview, onPicture) {
  let settings = { width: 640, height: 480, fps: 10, delay: 0, full: false };
  let waiting = [];   // pictures that are still "on their way"
  let current = null;
  let lastTaken = -Infinity;
  let canvas = null;
  const screen = drawOn(preview);

  function take(now) {
    const { videoWidth: vw, videoHeight: vh } = video;
    const width = settings.full ? vw : settings.width;
    const height = settings.full ? vh : settings.height;
    if (canvas?.width !== width || canvas?.height !== height) canvas = new OffscreenCanvas(width, height);
    // Fill the whole picture, cutting off what does not fit (as a sensor would).
    const scale = Math.max(width / vw, height / vh);
    const sw = width / scale;
    const sh = height / scale;
    drawOn(canvas).drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, width, height);
    waiting.push({
      bitmap: canvas.transferToImageBitmap(),
      time: video.currentTime,
      due: now + (settings.full ? 0 : settings.delay),
    });
    if (waiting.length > MAX_WAITING) waiting.shift().bitmap.close();
  }

  function tick(now) {
    requestAnimationFrame(tick);
    if (!painted || video.readyState < 2 || !video.videoWidth || video.seeking) return;
    const interval = settings.full ? 0 : 1000 / settings.fps;
    if (now - lastTaken >= interval - 4) { // screens do not tick at exactly 1000/fps
      lastTaken = now;
      take(now);
    }
    let arrived = false;
    while (waiting.length && waiting[0].due <= now) {
      current?.bitmap.close();
      current = waiting.shift();
      arrived = true;
    }
    if (!arrived) return;
    const { bitmap } = current;
    // The preview is small, so there is no need to draw a 4K picture in full.
    const shrink = Math.min(1, 640 / bitmap.width);
    const pw = Math.round(bitmap.width * shrink);
    const ph = Math.round(bitmap.height * shrink);
    if (preview.width !== pw || preview.height !== ph) { preview.width = pw; preview.height = ph; }
    screen.drawImage(bitmap, 0, 0, pw, ph);
    onPicture(current);
  }
  requestAnimationFrame(tick);

  // A video can say it is ready before its first picture is painted. Until
  // then it would only give black pictures.
  const canTell = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
  let painted = !canTell;
  function watchFirstPicture() {
    if (!canTell) return;
    painted = false;
    video.requestVideoFrameCallback(() => { painted = true; });
  }
  video.addEventListener('loadstart', watchFirstPicture);

  function reset() {
    for (const p of waiting) p.bitmap.close();
    current?.bitmap.close();
    waiting = [];
    current = null;
    lastTaken = -Infinity;
    screen.clearRect(0, 0, preview.width, preview.height);
  }

  return {
    reset,
    configure(next) { settings = { ...settings, ...next }; reset(); },
    get current() { return current; },
  };
}
