// Object detection for ai.detectObjects(). Runs in its own thread, loaded the
// first time an app needs it. Everything is served from this website.
let worker = null;
let nextId = 1;
const waiting = new Map();

export function detectObjects(bitmap, onLoading) {
  if (!worker) {
    onLoading();
    worker = new Worker(new URL('./detector-worker.js?v=fa18d77f', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      const { resolve, reject } = waiting.get(data.id);
      waiting.delete(data.id);
      if (data.error) reject(new Error(data.error));
      else resolve(data.objects);
    };
    worker.onerror = (event) => {
      event.preventDefault();
      worker = null; // the next call tries again
      for (const { reject } of waiting.values()) reject(new Error('The object model could not be started.'));
      waiting.clear();
    };
  }
  return new Promise((resolve, reject) => {
    const id = nextId++;
    waiting.set(id, { resolve, reject });
    worker.postMessage({ id, bitmap }, [bitmap]);
  });
}
