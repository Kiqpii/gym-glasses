// Talks to the speech worker. One worker per job; stopping it stops everything.
import { MODELS } from './models.js?v=fa18d77f';

/**
 * on: { download({ loaded, total }), loaded({ device, threads }), progress({ part }),
 *       done({ sentences }), text({ sentences, end }), talking({ on }), note({ text }), error({ message }) }
 */
export function startEngine({ model, graphics, on }) {
  // From a blob, so that the page's security rules also hold inside the worker.
  const code = `import ${JSON.stringify(new URL('./worker.js?v=fa18d77f', import.meta.url).href)};`;
  const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
  const worker = new Worker(url, { type: 'module' });
  let stopped = false;
  const queue = [];
  let ready = false;

  const send = (message, transfer = []) => {
    if (stopped) return;
    if (ready) worker.postMessage(message, transfer);
    else queue.push([message, transfer]);
  };
  worker.onmessage = ({ data: { type, ...data } }) => {
    if (stopped) return;
    if (type === 'ready') {
      ready = true;
      for (const [message, transfer] of queue.splice(0)) worker.postMessage(message, transfer);
    } else on[type]?.(data);
  };
  worker.onerror = (event) => {
    event.preventDefault();
    if (!stopped) on.error?.({ message: event.message || 'The speech part could not be started.' });
  };
  send({ type: 'load', model, graphics });
  return {
    send,
    stop() {
      stopped = true;
      worker.terminate();
      URL.revokeObjectURL(url);
    },
  };
}

/** Is the model already on this computer? */
export async function isDownloaded(name) {
  if (!('caches' in window)) return false;
  const { id, revision } = MODELS[name];
  try {
    const keys = await (await caches.open('transformers-cache')).keys();
    const files = keys.filter(({ url }) => url.includes(`${id}/resolve/${revision}/`)).map(({ url }) => url);
    return ['encoder', 'decoder'].every((part) => files.some((url) => url.includes(`/${part}`) && /\.onnx(_data)?$/.test(url)));
  } catch { return false; }
}

export async function deleteModels() {
  await caches.delete('transformers-cache');
}

/** The sound of a video file as one channel at 16000 samples a second, or null without sound. */
export async function soundOf(file) {
  if (file.size > 1.9e9) throw new Error('This file is too big to read at once (more than 1.9 GB). Cut or shrink the video first, or choose Live.');
  const context = new OfflineAudioContext(1, 1, 16000);
  let buffer;
  try {
    buffer = await context.decodeAudioData(await file.arrayBuffer());
  } catch { return null; }
  const mono = new Float32Array(buffer.length);
  for (let c = 0; c < buffer.numberOfChannels; c += 1) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < mono.length; i += 1) mono[i] += data[i] / buffer.numberOfChannels;
  }
  return mono;
}
