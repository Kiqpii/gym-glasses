// Makes the app work offline. Online it always fetches the newest files, so
// your changes show up by themselves. With no (or very slow) signal it uses
// the copy saved on the phone. New file in the app? Add it to FILES.
const PREFIX = 'glasses-gym-';
const CACHE = `${PREFIX}v2`;
const FILES = [
  './',
  'manifest.webmanifest',
  'css/style.css',
  'fonts/hanken-grotesk.woff2',
  'fonts/hanken-grotesk-ext.woff2',
  'licences.html',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/apple-touch-icon.png',
  'js/app.js',
  'js/alerts.js',
  'js/dialogs.js',
  'js/screens.js',
  'js/storage.js',
  'js/templates.js',
  'js/core/workout.js',
  'js/core/screen.js',
  'js/core/stats.js',
  'js/display/phone-display.js',
  'js/input/gestures.js',
  'js/input/phone-button.js',
];
const PATIENCE_MS = 3000;
let slowUntil = 0; // after one timeout, stop waiting for the network for a while

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Other apps on the same github.io address have their own caches: leave them.
    const old = (await caches.keys()).filter((k) => k.startsWith(PREFIX) && k !== CACHE);
    await Promise.all(old.map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  // The glasses emulator is a separate app in the same website.
  if (request.url.startsWith(`${self.registration.scope}emulator/`)) return;
  event.respondWith(respond(event, request));
});

async function respond(event, request) {
  const cache = await caches.open(CACHE);
  const path = request.url.split(/[?#]/)[0];
  const isHome = path === self.registration.scope || path === `${self.registration.scope}index.html`;
  const key = isHome ? './' : request;
  const saved = await cache.match(key, { ignoreSearch: true });

  const network = fetch(request.url, { cache: 'no-cache' }).then(async (response) => {
    if (response.ok && !response.redirected) await cache.put(key, response.clone());
    return response;
  });
  event.waitUntil(network.catch(() => {}));
  if (!saved) return network;

  const patience = Date.now() < slowUntil ? 0 : PATIENCE_MS;
  const timeout = new Promise((resolve) => setTimeout(resolve, patience, null));
  const response = await Promise.race([network.catch(() => null), timeout]);
  if (response?.ok) return response;
  slowUntil = Date.now() + 30000;
  return saved;
}
