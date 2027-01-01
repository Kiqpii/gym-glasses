// Runs ONE app in its own thread, so a crash or an endless loop cannot touch
// the emulator. This is the emulator's "device" for api/glasses.js.
import { createGlasses } from '../api/glasses.js?v=fa18d77f';

const post = self.postMessage.bind(self);
const createObjectURL = URL.createObjectURL.bind(URL);
/** An app is a file (url) or pasted text (code). */
const load = ({ url, code }) => import(url ?? createObjectURL(
  new Blob([code, '\n//# sourceURL=pasted-app.js'], { type: 'text/javascript' }), // the name shows in errors
));

// Apps should only use the glasses API, so take away the shortcuts around it.
for (const name of [
  'fetch', 'XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'EventSource', 'WebTransport',
  'indexedDB', 'caches', 'BroadcastChannel', 'Worker', 'importScripts', 'postMessage',
]) {
  try { Object.defineProperty(self, name, { value: undefined, configurable: false }); } catch { /* not there */ }
}

const waiting = new Map();
let nextId = 1;
let onEvent = () => {};
let failed = false;

// Pictures for the display: only the newest matters, at most ~60 a second.
let newestDisplay = null;
let displayTimer = null;
let lastDisplay = 0;
function flushDisplay() {
  displayTimer = null;
  lastDisplay = performance.now();
  post({ type: 'send', name: 'display.show', data: newestDisplay });
}
function sendDisplay(shapes) {
  newestDisplay = shapes;
  if (displayTimer !== null) return;
  const pause = 16 - (performance.now() - lastDisplay);
  if (pause <= 0) flushDisplay();
  else displayTimer = setTimeout(flushDisplay, pause);
}

function fail(error) {
  if (failed) return;
  failed = true;
  const isError = error instanceof Error;
  post({
    type: 'crash',
    message: isError ? `${error.name}: ${error.message}` : String(error),
    stack: isError ? String(error.stack ?? '') : '',
  });
}

const device = {
  request(name, data, transfer = []) {
    return new Promise((resolve, reject) => {
      const id = nextId++;
      waiting.set(id, { resolve, reject });
      post({ type: 'request', id, name, data }, transfer);
    });
  },
  send(name, data) {
    if (name === 'display.show') sendDisplay(data);
    else post({ type: 'send', name, data });
  },
  onEvent(handler) { onEvent = handler; },
  onFailure: fail,
};

self.addEventListener('message', async ({ data: message }) => {
  switch (message.type) {
    case 'ping':
      post({ type: 'pong' });
      break;
    case 'event':
      onEvent(message.name, message.data);
      break;
    case 'response': {
      const { resolve, reject } = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error === undefined) resolve(message.value);
      else reject(new Error(message.error));
      break;
    }
    case 'start':
      try {
        const app = await load(message.app);
        if (typeof app.default !== 'function') {
          throw new Error('The app must contain: export default function (glasses) { ... }');
        }
        const finished = app.default(createGlasses(device));
        post({ type: 'started' });
        await finished;
      } catch (error) {
        fail(error);
      }
      break;
    default:
  }
});
self.addEventListener('error', (event) => {
  event.preventDefault();
  fail(event.error ?? event.message);
});
self.addEventListener('unhandledrejection', (event) => {
  event.preventDefault();
  fail(event.reason);
});
post({ type: 'ready' });
