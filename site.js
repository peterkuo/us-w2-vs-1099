'use strict';

// Do not force-reload while the user is actively editing an input or select control.
function canApplyUpdate() {
  return !document.activeElement || !document.activeElement.matches('input, select, textarea');
}

const installedMode = navigator.standalone === true ||
  matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches;
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const button = document.getElementById('update');
  const status = document.getElementById('updateStatus');
  const workers = navigator.serviceWorker;
  workers.register('./sw.js', { updateViaCache: 'none' })
    .catch(error => console.warn('Offline cache unavailable', error));

  function report(key) {
    status.dataset.text = key;
    status.textContent = (messages[document.documentElement.lang] || messages.en)[key];
  }

  if (!workers.controller) {
    workers.ready.then(reg => reg.active.postMessage(installedMode ? 'prime-installed' : 'prime-browser'))
      .catch(() => {});
  }
  const hint = document.querySelector('[data-text="browserUpdates"]');
  if (installedMode && hint) {
    hint.dataset.text = 'updates';
    hint.textContent = (messages[document.documentElement.lang] || messages.en).updates;
  }
  button.hidden = !installedMode;
  button.onclick = async () => {
    if (button.disabled) return;
    button.disabled = true;
    report('checking');
    const channel = new MessageChannel();
    let timer;
    try {
      const version = await new Promise((resolve, reject) => {
        timer = setTimeout(reject, 30000);
        channel.port1.onmessage = event => resolve(event.data);
        workers.ready.then(reg => {
          reg.active.postMessage('check-and-update', [channel.port2]);
        }).catch(reject);
      });
      if (!Number.isInteger(version)) throw Error('Update unavailable');
      if (version <= Number(RELEASE.slice(1))) report('latest');
      else {
        report('updated');
        if (document.visibilityState === 'visible' && document.querySelector('dialog').open &&
            canApplyUpdate()) location.reload();
      }
    } catch {
      report('updateFailed');
    } finally {
      clearTimeout(timer);
      channel.port1.close();
      button.disabled = false;
    }
  };
}

// Count public page visits only. Keep URL parameters and application data private.
(() => {
  const path = '/us-w2-vs-1099/';
  if (typeof window === 'undefined' || location.origin !== 'https://peterkuo.github.io' ||
      (location.pathname !== path && location.pathname !== path + 'index.html') ||
      window.top !== window.self || !navigator.onLine) return;

  function countVisit() {
    if (document.visibilityState !== 'visible' || document.prerendering) return;
    document.removeEventListener('visibilitychange', countVisit);
    if (!navigator.onLine) return;
    const endpoint = 'https://taione.goatcounter.com/count?p=' + path +
      '&t=us-w2-vs-1099&rnd=' + Math.random().toString(36).slice(2);
    fetch(endpoint, {
      mode: 'no-cors', credentials: 'omit', referrerPolicy: 'origin',
      cache: 'no-store'
    }).catch(() => {});
  }
  document.addEventListener('visibilitychange', countVisit);
  countVisit();
})();
// End page count.

(() => {
  if (typeof window === 'undefined' || location.origin !== 'https://peterkuo.github.io' ||
      !['/us-w2-vs-1099/', '/us-w2-vs-1099/index.html'].includes(location.pathname)) return;
  function notice() {
    const status = document.getElementById('updateStatus');
    if (status) {
      const note = document.createElement('small');
      note.dir = 'auto';
      note.style.display = 'block';
      note.style.overflowWrap = 'anywhere';
      note.textContent = 'Online page views only · GoatCounter';
      status.after(note);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', notice, { once: true });
  else notice();
})();
