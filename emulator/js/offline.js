// Starts sw.js, which makes the page work offline and faster. See there.
const TRIED = 'glasses-emulator:reloaded';

async function hasGraphicsCard() {
  try { return Boolean(await navigator.gpu?.requestAdapter()); } catch { return false; }
}

/** The first visit may load the page a second time, before anything is shown. */
export async function prepareWebsite() {
  if (!('serviceWorker' in navigator)) return;
  const container = navigator.serviceWorker;
  try {
    await container.register(new URL('../sw.js', import.meta.url));
    if (window.crossOriginIsolated || sessionStorage.getItem(TRIED)) return;
    // With a graphics card, extra processor cores do not matter.
    if (await hasGraphicsCard()) return;
    sessionStorage.setItem(TRIED, '1');
    if (!container.controller) {
      await Promise.race([
        new Promise((resolve) => { container.addEventListener('controllerchange', resolve, { once: true }); }),
        new Promise((resolve) => { setTimeout(resolve, 4000); }),
      ]);
    }
    if (container.controller) {
      window.location.reload();
      await new Promise(() => {}); // the page is going away
    }
  } catch { /* private window: works online only */ }
}
