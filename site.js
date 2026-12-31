'use strict';

function canApplyUpdate() {
  try { return globalThis.webAppCanReload?.() === true; }
  catch { return false; }
}

function getNormalizedDict() {
  if (typeof messages === 'undefined') return {};
  const raw = (document.documentElement.lang || 'en');
  if (messages[raw]) return messages[raw];
  const base = raw.toLowerCase().split('-')[0];
  const match = Object.keys(messages).find(k => k.toLowerCase().startsWith(base));
  return (match && messages[match]) || messages['en'] || messages.en || Object.values(messages)[0] || {};
}

const fromWebApps = (typeof window !== 'undefined' && window.__fromWebApps === true) ||
  (typeof location !== 'undefined' && new URLSearchParams(location.search).get('from') === 'webApps');
if (fromWebApps && typeof window !== 'undefined' && typeof history !== 'undefined' && history.replaceState) {
  window.__fromWebApps = true;
  const cleanUrl = new URL(location.href);
  if (cleanUrl.searchParams.get('from') === 'webApps') {
    cleanUrl.searchParams.delete('from');
    history.replaceState(history.state, '', cleanUrl.href);
  }
}
const installedMode = !fromWebApps && (navigator.standalone === true ||
  matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const button = document.getElementById('update');
  const status = document.getElementById('updateStatus');
  const workers = navigator.serviceWorker;
  workers.register('./sw.js', { updateViaCache: 'none' })
    .catch(error => console.warn('Offline cache unavailable', error));

  function report(key) {
    if (!status) return;
    status.dataset.text = key;
    const dict = getNormalizedDict();
    status.textContent = dict[key] || '';
  }

  function queryWorkerRelease(worker, timeoutMs = 4000) {
    if (!worker || typeof MessageChannel !== 'function') return Promise.resolve(null);
    return new Promise(resolve => {
      let settled = false;
      const ch = new MessageChannel();
      const finish = val => {
        if (settled) return;
        settled = true;
        clearTimeout(t);
        try { ch.port1.close(); } catch {}
        resolve(val);
      };
      const t = setTimeout(() => finish(null), timeoutMs);
      ch.port1.onmessage = e => finish(typeof e.data === 'string' ? e.data : null);
      try { worker.postMessage('get-release', [ch.port2]); } catch { finish(null); }
    });
  }

  if (!workers.controller) {
    workers.ready.then(reg => {
      if (!reg.active) return;
      const msg = installedMode ? 'prime-installed' : 'prime-browser';
      if (typeof MessageChannel === 'function') {
        const ch = new MessageChannel();
        ch.port1.onmessage = event => {
          ch.port1.close();
          if (typeof window !== 'undefined' && typeof CustomEvent === 'function') {
            window.dispatchEvent(new CustomEvent('webapp-cache-ready', { detail: Boolean(event.data) }));
          }
        };
        reg.active.postMessage(msg, [ch.port2]);
      } else {
        reg.active.postMessage(msg);
      }
    }).catch(() => {});
  }

  const hint = document.querySelector('[data-text="browserUpdates"]');
  if (installedMode && hint) {
    hint.dataset.text = 'updates';
    const dict = getNormalizedDict();
    hint.textContent = dict.updates || '';
  }

  function waitForWorkerInstalled(worker, timeoutMs = 8000) {
    if (!worker) return Promise.resolve('none');
    if (worker.state === 'installed' || worker.state === 'activated') return Promise.resolve(worker.state);
    if (worker.state === 'redundant') return Promise.resolve('redundant');
    return new Promise(resolve => {
      let settled = false;
      const finish = st => {
        if (settled) return;
        settled = true;
        clearTimeout(timerId);
        worker.removeEventListener?.('statechange', onState);
        resolve(st);
      };
      const onState = () => {
        if (worker.state === 'installed' || worker.state === 'activated' || worker.state === 'redundant') finish(worker.state);
      };
      const timerId = setTimeout(() => finish('timeout'), timeoutMs);
      worker.addEventListener?.('statechange', onState);
    });
  }

  function waitForTargetController(targetWorker, prevController, timeoutMs = 8000) {
    if (!targetWorker) return Promise.resolve(false);
    if (workers.controller === targetWorker) return Promise.resolve(true);
    return new Promise(resolve => {
      let settled = false;
      const finish = ok => {
        if (settled) return;
        settled = true;
        clearTimeout(timerId);
        workers.removeEventListener?.('controllerchange', onChange);
        resolve(ok);
      };
      const onChange = () => {
        const cur = workers.controller;
        if (cur === targetWorker) finish(true);
        else if (cur && cur !== prevController) finish(false);
      };
      const timerId = setTimeout(() => finish(false), timeoutMs);
      workers.addEventListener?.('controllerchange', onChange);
      try { targetWorker.postMessage({ type: 'SKIP_WAITING' }); } catch { finish(false); }
    });
  }

  if (button) {
    button.hidden = !installedMode;
    button.onclick = async () => {
      if (button.disabled) return;
      button.disabled = true;
      report('checking');
      const channel = new MessageChannel();
      let timer;
      try {
        const reg = await workers.ready;
        const version = await new Promise((resolve, reject) => {
          timer = setTimeout(reject, 30000);
          channel.port1.onmessage = event => resolve(event.data);
          reg.active.postMessage('check-and-update', [channel.port2]);
        });
        if (!Number.isInteger(version)) throw Error('Update unavailable');
        if (version <= Number(RELEASE.slice(1))) {
          report('latest');
        } else {
          const expectedRel = 'v' + String(version).padStart(3, '0');
          const prevController = workers.controller;
          let earlySwitched = false;
          const onEarlyChange = () => { earlySwitched = true; };
          workers.addEventListener?.('controllerchange', onEarlyChange);
          try { await reg.update?.(); } finally { workers.removeEventListener?.('controllerchange', onEarlyChange); }

          let switched = false;
          if (reg.waiting) {
            switched = await waitForTargetController(reg.waiting, prevController);
          } else if (reg.installing) {
            const installing = reg.installing;
            const st = await waitForWorkerInstalled(installing);
            if (st === 'installed') switched = await waitForTargetController(installing, prevController);
            else if (st === 'activated') switched = workers.controller === installing;
          } else if (
            (earlySwitched || workers.controller !== prevController) &&
            workers.controller &&
            workers.controller === reg.active &&
            workers.controller !== prevController
          ) {
            const activeRel = await queryWorkerRelease(workers.controller);
            switched = activeRel === expectedRel || (activeRel && Number(activeRel.slice(1)) === version);
          }

          if (!switched) throw Error('Controller did not switch');
          report('updated');
          if (document.visibilityState === 'visible' && document.querySelector('dialog')?.open && canApplyUpdate()) {
            location.reload();
          }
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
}

(() => {
  const path = '/us-w2-vs-1099/';
  if (typeof window === 'undefined' || location.origin !== 'https://peterkuo.github.io' ||
      (location.pathname !== path && location.pathname !== path + 'index.html') ||
      window.top !== window.self || !navigator.onLine) return;

  function countVisit() {
    if (document.visibilityState !== 'visible' || document.prerendering) return;
    document.removeEventListener('visibilitychange', countVisit);
    if (!navigator.onLine) return;
    const url = 'https://taione.goatcounter.com/count?p=' + encodeURIComponent(path) + '&t=' + encodeURIComponent(document.title) + '&rnd=' + Math.random();
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.src = url;
  }
  if (document.visibilityState === 'visible' && !document.prerendering) countVisit();
  else document.addEventListener('visibilitychange', countVisit);
})();
