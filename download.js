'use strict';

const offlineLink = document.getElementById('offline');
if (offlineLink?.href && 'caches' in window && navigator.serviceWorker && URL.createObjectURL) {
  let bound = false;
  const originalHref = offlineLink.href;
  const cacheName = 'us-w2-vs-1099-' + RELEASE;
  const bindOffline = async () => {
    if (bound) return;
    try {
      await navigator.serviceWorker.ready;
      const cache = await caches.open(cacheName);
      const response = (await cache.match(originalHref, { ignoreSearch: true })) ||
        (await cache.match('./offline.html', { ignoreSearch: true }));
      if (!response?.ok) return;
      const file = await response.blob();
      if (!bound && (await file.text()).includes("const RELEASE = '" + RELEASE + "';")) {
        bound = true;
        offlineLink.href = URL.createObjectURL(file);
      }
    } catch {}
  };
  bindOffline();
  window.addEventListener?.('webapp-cache-ready', bindOffline);
  navigator.serviceWorker.addEventListener?.('controllerchange', bindOffline);
}

document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.altKey || event.shiftKey ||
      event.ctrlKey === event.metaKey || event.key.toLowerCase() !== 's') return;
  const link = document.getElementById('offline');
  if (!link || !event.cancelable) return;
  event.preventDefault();
  if (!event.repeat) link.click();
});
