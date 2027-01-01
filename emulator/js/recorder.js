// Records the video with the glasses display on top.
import { DISPLAY_SIZE } from './display.js?v=fa18d77f';
import { drawOn } from './canvas.js?v=fa18d77f';

const MAX_SIDE = 1920;
const TYPES = [
  'video/mp4;codecs="avc1.640028,mp4a.40.2"',
  'video/mp4',
  'video/webm;codecs="vp9,opus"',
  'video/webm',
];

export function createRecorder({ video, display, getPlace, getShade, getAudioTracks, onDone, onError }) {
  let active = null;

  function start() {
    const scale = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round((video.videoWidth * scale) / 2) * 2; // MP4 needs even sizes
    canvas.height = Math.round((video.videoHeight * scale) / 2) * 2;
    const ctx = drawOn(canvas);

    function draw() {
      ctx.globalCompositeOperation = 'source-over';
      if (video.readyState >= 2) ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const place = getPlace();
      const side = place.size * canvas.width;
      const x = place.x * canvas.width;
      const y = place.y * canvas.height;
      const shade = getShade();
      if (shade) {
        ctx.fillStyle = `rgb(0 0 0 / ${shade.strength})`;
        ctx.beginPath();
        if (shade.round) ctx.arc(x + side / 2, y + side / 2, side / 2, 0, 2 * Math.PI);
        else ctx.rect(x, y, side, side);
        ctx.fill();
      }
      // "screen" adds light, as real glasses do: black adds nothing.
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(display.canvas, 0, 0, DISPLAY_SIZE, DISPLAY_SIZE, x, y, side, side);
      if (active) active.frame = requestAnimationFrame(draw);
    }

    const stream = canvas.captureStream(30);
    // Copies, so that stopping the recording does not stop the video's sound.
    for (const track of getAudioTracks()) stream.addTrack(track.clone());
    const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 });
    const parts = [];
    recorder.ondataavailable = ({ data }) => { if (data.size) parts.push(data); };
    recorder.onerror = ({ error }) => onError(error);
    recorder.onstop = () => {
      for (const track of stream.getTracks()) track.stop();
      if (active?.recorder === recorder) { cancelAnimationFrame(active.frame); active = null; }
      const type = recorder.mimeType || mimeType || 'video/webm';
      onDone(new Blob(parts, { type }), type.includes('mp4') ? 'mp4' : 'webm');
    };
    active = { recorder, startedAt: Date.now(), frame: 0 };
    draw();
    recorder.start(1000);
  }

  function stop() {
    if (!active) return;
    const { recorder, frame } = active;
    cancelAnimationFrame(frame);
    active = null;
    if (recorder.state !== 'inactive') recorder.stop();
  }

  return {
    start,
    stop,
    get recording() { return active !== null; },
    get seconds() { return active ? (Date.now() - active.startedAt) / 1000 : 0; },
  };
}
