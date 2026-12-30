// Two jobs for the emulator page:
// 1. It works offline: online the newest files are always used, and a copy is
//    kept for when there is no internet.
// 2. It adds the two headers that let speech recognition use several processor
//    cores at once. GitHub Pages cannot send them itself.
const CACHE = 'glasses-emulator-files';
const SCOPE = new URL('./', self.location.href).href;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE)) return; // never touches the AI or model requests
  event.respondWith(answer(event, request));
});

function withHeaders(response) {
  if (response.status === 0) return response;
  const headers = new Headers(response.headers);
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function answer(event, request) {
  const key = request.url.split(/[?#]/)[0]; // apps are asked for with ?v=<time>
  try {
    const response = await fetch(request.url, { cache: 'no-cache' });
    if (response.status === 200 && !response.redirected) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then((cache) => cache.put(key, copy)).catch(() => {})); // a full disk is no reason to fail
    }
    return withHeaders(response);
  } catch (error) {
    const saved = await (await caches.open(CACHE)).match(key);
    if (saved) return withHeaders(saved);
    throw error;
  }
}
