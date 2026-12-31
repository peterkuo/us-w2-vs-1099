importScripts('./version.js');

const CACHE_PREFIX = 'us-w2-vs-1099-';
const CACHE = `${CACHE_PREFIX}${RELEASE}`;
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './version.js',
  './locales.js',
  './calc-kit.js',
  './calc-shell.js',
  './calc-descriptor.js',
  './calc.js',
  './app.js',
  './site.js',
  './download.js',
  './versions.js',
  './manifest.webmanifest',
  './offline.html',
  './LICENSE',
  './icons/app-180.png',
  './icons/app-192.png',
  './icons/app-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function isCacheComplete(cacheName) {
  try {
    const cache = await caches.open(cacheName);
    for (const asset of ASSETS) {
      const hit = await cache.match(asset);
      if (!hit) return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function primeCache(cacheName = CACHE) {
  try {
    const cache = await caches.open(cacheName);
    await cache.addAll(ASSETS);
    return await isCacheComplete(cacheName);
  } catch {
    return false;
  }
}

async function checkAndUpdate() {
  try {
    const res = await fetch('./version.js', { cache: 'no-store' });
    if (!res.ok) return null;
    const text = await res.text();
    const match = text.match(/RELEASE\s*=\s*'(v\d+)'/);
    if (!match) return null;
    const remoteRelease = match[1];
    const remoteVer = Number(remoteRelease.slice(1));
    const currentVer = Number(RELEASE.slice(1));
    if (remoteVer > currentVer) {
      const nextCache = `${CACHE_PREFIX}${remoteRelease}`;
      const alreadyComplete = await isCacheComplete(nextCache);
      if (!alreadyComplete) {
        const primed = await primeCache(nextCache);
        if (!primed) return null;
      }
    }
    return remoteVer;
  } catch {
    return null;
  }
}

self.addEventListener('message', event => {
  const port = event.ports && event.ports[0];
  if (event.data === 'SKIP_WAITING' || (event.data && event.data.type === 'SKIP_WAITING')) {
    self.skipWaiting();
    return;
  }
  if (event.data === 'get-release') {
    if (port) port.postMessage(RELEASE);
    return;
  }
  if (event.data === 'prime-installed' || event.data === 'prime-browser') {
    event.waitUntil(isCacheComplete(CACHE).then(ok => { if (port) port.postMessage(ok); }));
    return;
  }
  if (event.data === 'check-and-update') {
    event.waitUntil(checkAndUpdate().then(ver => { if (port) port.postMessage(ver); }));
  }
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async cache => {
      const hit = await cache.match(event.request);
      if (hit) return hit;
      if (event.request.mode === 'navigate') {
        const scopeBase = (self.registration && self.registration.scope) || (self.location.origin + '/us-w2-vs-1099/');
        const scopePath = new URL(scopeBase).pathname.replace(/\/?$/, '/');
        if (url.pathname === scopePath || url.pathname === scopePath + 'index.html') {
          const navFallback = await cache.match('./index.html');
          if (navFallback) return navFallback;
        }
      }
      return fetch(event.request);
    })
  );
});
