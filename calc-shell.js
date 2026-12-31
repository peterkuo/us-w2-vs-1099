/**
 * calculator-kit Locked Gold-Standard App Shell (v1.1.0-shell)
 *
 * Centralizes all verified R099 / Privacy / Multi-Tab V2 Storage / Clipboard-Fallback /
 * Undo / Corrupt-Recovery / Invalid-Input-Clear invariants so individual regional apps
 * only implement their domain descriptor, calc.js, and compact UI binding.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.calcKitShell = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  'use strict';

  const SHELL_VERSION = '1.1.0-shell';

  function createStorageAdapter(storageKeys, stateSchema) {
    let storageOptIn = false;
    let dirtyUnsaved = false;
    let conflictPending = false;
    let storageCorruptError = false;
    let clearFailedError = false;
    let pendingClearConfirm = false;
    let pendingRecoverConfirm = false;

    let lastKnownV2Raw = null;
    let lastKnownV2Known = false;
    let knownOptInGen = null;
    let knownOptInGenKnown = false;
    let bootSnapshotKnown = false;
    let bootV2Raw = null;
    let bootOptIn = null;
    let bootOptInGen = null;

    function safeGet(key) {
      try { return { ok: true, value: localStorage.getItem(key) }; }
      catch { return { ok: false, value: null }; }
    }
    function safeSet(key, val) {
      try { localStorage.setItem(key, val); return true; }
      catch { return false; }
    }
    function safeRemove(key) {
      try { localStorage.removeItem(key); return true; }
      catch { return false; }
    }
    function genToken() {
      return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    }

    function readSavedV2() {
      const r = safeGet(storageKeys.stateV2);
      if (!r.ok) return { ok: false, raw: null, valid: false, runtime: null };
      if (r.value === null) {
        const m = safeGet(storageKeys.mirrorV2);
        if (m.ok && m.value !== null) {
          try {
            const parsedM = JSON.parse(m.value);
            if (stateSchema.isValidV2(parsedM)) {
              return { ok: true, raw: m.value, valid: true, runtime: stateSchema.v2ToRuntime(parsedM), fromMirror: true };
            }
          } catch {}
        }
        return { ok: true, raw: null, valid: false, runtime: null };
      }
      try {
        const parsed = JSON.parse(r.value);
        if (stateSchema.isValidV2(parsed)) {
          return { ok: true, raw: r.value, valid: true, runtime: stateSchema.v2ToRuntime(parsed) };
        }
        return { ok: true, raw: r.value, valid: false, runtime: null, corrupt: true };
      } catch {
        return { ok: true, raw: r.value, valid: false, runtime: null, corrupt: true };
      }
    }

    function restoreKeyIfOwned(key, writtenVal, prevVal, expectedGen) {
      const genCheck = safeGet(storageKeys.optInGen);
      if (!genCheck.ok || genCheck.value !== expectedGen) return false;
      const cur = safeGet(key);
      if (!cur.ok || cur.value !== writtenVal) return false;
      return prevVal === null ? safeRemove(key) : safeSet(key, prevVal);
    }

    function writeStateV2(nextRuntime, isFirstOptIn = false, forceOverwrite = false) {
      if (!storageOptIn && !isFirstOptIn) return false;
      if (conflictPending || storageCorruptError) return false;

      // P1-01 Guard: NEVER persist an invalid or cross-field-broken candidate state.
      const candidateV2 = stateSchema.runtimeToV2(nextRuntime);
      if (!stateSchema.isValidV2(candidateV2)) {
        dirtyUnsaved = true;
        return false;
      }

      if (!isFirstOptIn && (!lastKnownV2Known || !knownOptInGenKnown)) {
        conflictPending = true;
        dirtyUnsaved = true;
        return false;
      }

      const prevV2Res = safeGet(storageKeys.stateV2);
      const prevOptRes = safeGet(storageKeys.optIn);
      const prevGenRes = safeGet(storageKeys.optInGen);
      if (!prevV2Res.ok || !prevOptRes.ok || !prevGenRes.ok) {
        conflictPending = true;
        lastKnownV2Known = false;
        knownOptInGenKnown = false;
        dirtyUnsaved = true;
        return false;
      }

      if (isFirstOptIn && !forceOverwrite) {
        if (!bootSnapshotKnown || prevV2Res.value !== bootV2Raw || prevOptRes.value !== bootOptIn || prevGenRes.value !== bootOptInGen) {
          conflictPending = true;
          dirtyUnsaved = true;
          return false;
        }
      } else if (!isFirstOptIn) {
        if (prevV2Res.value !== lastKnownV2Raw || prevGenRes.value !== knownOptInGen || prevOptRes.value !== '1') {
          conflictPending = true;
          dirtyUnsaved = true;
          return false;
        }
      }

      const payload = JSON.stringify(candidateV2);
      const nextGen = isFirstOptIn ? genToken() : knownOptInGen;
      if (prevV2Res.value !== null) safeSet(storageKeys.mirrorV2, prevV2Res.value);

      const wroteGen = isFirstOptIn ? safeSet(storageKeys.optInGen, nextGen) : true;
      const wroteOpt = wroteGen ? safeSet(storageKeys.optIn, '1') : false;
      const wroteV2 = wroteOpt ? safeSet(storageKeys.stateV2, payload) : false;

      if (!wroteGen || !wroteOpt || !wroteV2) {
        let ok = true;
        if (wroteV2) ok = restoreKeyIfOwned(storageKeys.stateV2, payload, prevV2Res.value, nextGen) && ok;
        if (wroteOpt) ok = restoreKeyIfOwned(storageKeys.optIn, '1', prevOptRes.value, nextGen) && ok;
        if (isFirstOptIn && wroteGen) ok = restoreKeyIfOwned(storageKeys.optInGen, nextGen, prevGenRes.value, nextGen) && ok;
        if (!ok) {
          conflictPending = true;
          lastKnownV2Known = false;
          knownOptInGenKnown = false;
        }
        dirtyUnsaved = true;
        return false;
      }

      safeRemove(storageKeys.mirrorV2);
      storageOptIn = true;
      clearFailedError = false;
      lastKnownV2Raw = payload;
      lastKnownV2Known = true;
      knownOptInGen = nextGen;
      knownOptInGenKnown = true;
      dirtyUnsaved = false;
      return true;
    }

    // P1-02 Guard: Verify ALL storage keys are actually removed before clearing opt-in state.
    function clearAllAppStorage() {
      const r1 = safeRemove(storageKeys.stateV2);
      const r2 = safeRemove(storageKeys.mirrorV2);
      const r3 = safeRemove(storageKeys.optIn);
      const r4 = safeRemove(storageKeys.optInGen);
      const v1 = safeGet(storageKeys.stateV2);
      const v2 = safeGet(storageKeys.mirrorV2);
      const v3 = safeGet(storageKeys.optIn);
      const v4 = safeGet(storageKeys.optInGen);
      const allCleared = r1 && r2 && r3 && r4 &&
        v1.ok && v1.value === null &&
        v2.ok && v2.value === null &&
        v3.ok && v3.value === null &&
        v4.ok && v4.value === null;

      if (!allCleared) {
        clearFailedError = true;
        pendingClearConfirm = false;
        lastKnownV2Known = false;
        knownOptInGenKnown = false;
        return false;
      }

      storageOptIn = false;
      storageCorruptError = false;
      conflictPending = false;
      clearFailedError = false;
      pendingClearConfirm = false;
      pendingRecoverConfirm = false;
      dirtyUnsaved = false;
      lastKnownV2Raw = null;
      lastKnownV2Known = true;
      knownOptInGen = null;
      knownOptInGenKnown = true;
      bootSnapshotKnown = true;
      bootV2Raw = null;
      bootOptIn = null;
      bootOptInGen = null;
      return true;
    }

    function bootFromStorage() {
      const optRes = safeGet(storageKeys.optIn);
      const genRes = safeGet(storageKeys.optInGen);
      const rawV2Res = safeGet(storageKeys.stateV2);
      const rec = readSavedV2();
      if (optRes.ok && genRes.ok && rawV2Res.ok) {
        bootSnapshotKnown = true;
        bootV2Raw = rawV2Res.value;
        bootOptIn = optRes.value;
        bootOptInGen = genRes.value;
      }
      if (optRes.ok && optRes.value === '1') {
        if (rec.ok && rec.valid && genRes.ok && genRes.value) {
          storageOptIn = true;
          lastKnownV2Raw = rec.fromMirror ? null : rec.raw;
          lastKnownV2Known = true;
          knownOptInGen = genRes.value;
          knownOptInGenKnown = true;
          return { restored: true, runtime: rec.runtime };
        }
        storageOptIn = false;
        storageCorruptError = true;
        lastKnownV2Known = false;
        knownOptInGenKnown = false;
        return { restored: false, runtime: null };
      }
      if (rec.ok && rec.corrupt) {
        storageCorruptError = true;
      }
      return { restored: false, runtime: null };
    }

    function reloadLatestFromStorage() {
      const rec = readSavedV2();
      const gen = safeGet(storageKeys.optInGen);
      const opt = safeGet(storageKeys.optIn);
      conflictPending = false;
      if (rec.ok && rec.valid && opt.ok && opt.value === '1' && gen.ok && gen.value) {
        storageOptIn = true;
        lastKnownV2Raw = rec.fromMirror ? null : rec.raw;
        lastKnownV2Known = true;
        knownOptInGen = gen.value;
        knownOptInGenKnown = true;
        dirtyUnsaved = false;
        return { ok: true, runtime: rec.runtime };
      }
      storageOptIn = false;
      dirtyUnsaved = false;
      return { ok: false, runtime: null };
    }

    function handleCrossTabStorageEvent(e) {
      if (!e.key) {
        storageOptIn = false;
        conflictPending = true;
        dirtyUnsaved = true;
        lastKnownV2Known = false;
        knownOptInGenKnown = false;
        return true;
      }
      if (e.key === storageKeys.stateV2 || e.key === storageKeys.optIn || e.key === storageKeys.optInGen) {
        if (e.key === storageKeys.optIn && e.newValue !== '1') {
          storageOptIn = false;
          conflictPending = true;
          dirtyUnsaved = true;
          lastKnownV2Known = false;
          knownOptInGenKnown = false;
          return true;
        }
        conflictPending = true;
        dirtyUnsaved = true;
        return true;
      }
      return false;
    }

    return {
      safeGet,
      safeSet,
      safeRemove,
      bootFromStorage,
      writeStateV2,
      clearAllAppStorage,
      reloadLatestFromStorage,
      handleCrossTabStorageEvent,
      getState: () => ({
        storageOptIn,
        dirtyUnsaved,
        conflictPending,
        storageCorruptError,
        clearFailedError,
        pendingClearConfirm,
        pendingRecoverConfirm
      }),
      setDirty: v => { dirtyUnsaved = Boolean(v); },
      setPendingClearConfirm: v => { pendingClearConfirm = Boolean(v); },
      setPendingRecoverConfirm: v => { pendingRecoverConfirm = Boolean(v); },
      clearConflict: () => { conflictPending = false; }
    };
  }

  // P1-06 Guard: Real execCommand('copy') fallback + selectable manual-copy textarea on failure.
  async function copyTextWithFallback(text, manualBoxEl, manualInputEl) {
    if (!text) return false;
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {}
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        copied = Boolean(document.execCommand && document.execCommand('copy'));
        ta.remove();
      } catch {
        copied = false;
      }
    }
    if (copied) {
      if (manualBoxEl) manualBoxEl.hidden = true;
      if (manualInputEl) manualInputEl.value = '';
      return true;
    }
    if (manualBoxEl && manualInputEl) {
      manualInputEl.value = text;
      manualBoxEl.hidden = false;
      try { manualInputEl.focus(); manualInputEl.select(); } catch {}
    }
    return false;
  }

  // R190/R198 CSV export with UTF-8 BOM + spreadsheet formula injection guard.
  function escapeCsvCell(raw) {
    let s = String(raw ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function exportCsvFile(filename, rows) {
    const csv = '\uFEFF' + rows.map(row => row.map(escapeCsvCell).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // P0-01 Privacy-clean share URL (never leaks private financial inputs or file:// null origins).
  function getCleanShareUrl(slug, loc) {
    const canonical = 'https://peterkuo.github.io/' + slug + '/';
    if (loc && (loc.protocol === 'https:' || loc.protocol === 'http:')) {
      return loc.origin + loc.pathname;
    }
    return canonical;
  }

  return Object.freeze({
    SHELL_VERSION,
    createStorageAdapter,
    copyTextWithFallback,
    escapeCsvCell,
    exportCsvFile,
    getCleanShareUrl
  });
});
