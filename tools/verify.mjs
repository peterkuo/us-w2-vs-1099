import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createCalculatorEngine } from './calculator-kit/runtime/engine.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

const calc = require(path.join(root, 'calc.js'));
const shell = require(path.join(root, 'calc-shell.js'));
const descriptor = require(path.join(root, 'calc-descriptor.js'));
const descriptorJson = JSON.parse(read('tools/calculator-kit/descriptor.json'));
const oracles = JSON.parse(read('tools/oracles/index.json'));
const { messages } = require(path.join(root, 'locales.js'));

const BASE_DEFAULTS = Object.fromEntries(descriptor.inputs.map(f => [f.id, String(f.default)]));

test('R219 test scope is versioned, linked and confirmed', () => {
  const profile = JSON.parse(read('tools/test-profile.json'));
  assert.equal(profile.status, 'confirmed');
  assert.equal(profile.checkedVersion, 'v004');
  assert.ok(Array.isArray(profile.tasks) && profile.tasks.length >= 1);
  assert.match(read('docs/HANDOFF.md'), /test-profile\.json/);
  validateDirectoryNames(JSON.parse(read('tools/directory-names.json')));
});

test('HTML invariants, zero inline styles, mobile first-screen 3 metrics, manual copy box, and SHA-256 CSP offline bundle', () => {
  const html = read('index.html');
  assert.match(html, /<html\b[^>]*\blang="en"[^>]*\bdata-region="US"/);
  assert.doesNotMatch(html, /\sstyle="/);
  assert.match(html, /<dialog\b[^>]*\bid="aboutDialog"[^>]*\baria-labelledby="aboutTitle"/);
  assert.match(html, /id="msSeTaxVal"/);
  assert.match(html, /id="msQbiDedVal"/);
  assert.match(html, /id="msRateVal"/);
  assert.match(html, /id="manualCopyBox"/);
  const offline = read('offline.html');
  assert.match(offline, /Content-Security-Policy/);
  assert.match(offline, /sha256-/);
  assert.doesNotMatch(offline, /unsafe-inline/i);
  assert.deepStrictEqual(descriptor, descriptorJson);
});

test('Trilingual en + es + zh-TW dictionary completeness (including update & recovery keys)', () => {
  const enKeys = Object.keys(messages.en).sort();
  const esKeys = Object.keys(messages.es).sort();
  const zhKeys = Object.keys(messages['zh-TW']).sort();
  assert.deepStrictEqual(esKeys, enKeys);
  assert.deepStrictEqual(zhKeys, enKeys);
  const html = read('index.html');
  for (const [, field] of html.matchAll(/data-text="([^"]+)"/g)) {
    assert.ok(messages.en[field], `Missing en.${field}`);
    assert.ok(messages.es[field], `Missing es.${field}`);
    assert.ok(messages['zh-TW'][field], `Missing zh-TW.${field}`);
  }
  for (const k of ['checking', 'latest', 'updated', 'updateFailed', 'conflictNotice', 'corruptNotice', 'clearFailedNotice', 'clearCorruptOnly', 'manualCopyLabel']) {
    assert.ok(messages.en[k] && messages.es[k] && messages['zh-TW'][k], `missing key ${k}`);
  }
});

test('T1-URGENT statutory regression guards: 2026 $184,500 SS cap, 92.35% SE base, 50% SE deduction & 20% Sec. 199A QBI', () => {
  const c100k = calc.computeUsW2Vs1099({ ...BASE_DEFAULTS, annualCompUsd: '100000.00' }, { evaluationDate: '2026-06-01' });
  assert.equal(c100k.ok, true);
  assert.equal(c100k.w2BaseFicaCents, 765000, 'Case 1: W-2 $100k FICA must be $7,650.00');
  assert.equal(c100k.w2QbiCents, 0, 'Case 1: W-2 QBI must be $0.00');
  assert.equal(c100k.seBaseCents, 9235000, 'Case 3: 1099 $100k SE base must be $92,350.00');
  assert.equal(c100k.c1099SeTaxCents, 1412955, 'Case 3: 1099 $100k SE tax must be $14,129.55');
  assert.equal(c100k.halfSeDedCents, 706478, 'Case 3: 1099 $100k 50% SE deduction must be $7,064.78');
  assert.equal(c100k.qbiDedCents, 1858704, 'Case 4: 1099 $100k 20% QBI must be $18,587.04');

  const c200k = calc.computeUsW2Vs1099({ ...BASE_DEFAULTS, annualCompUsd: '200000.00' }, { evaluationDate: '2026-06-01' });
  assert.equal(c200k.ok, true);
  assert.equal(c200k.w2BaseFicaCents, 1433900, 'Case 2: W-2 $200k base FICA must be $14,339.00');
  assert.equal(c200k.seBaseCents, 18470000, 'Case 5: 1099 $200k SE base must be $184,700.00');
  assert.equal(c200k.c1099SeTaxCents, 2823430, 'Case 5: 1099 $200k SE tax must be $28,234.30');
});

test('All 34 independent-hand-calculation Oracles match BOTH computeUsW2Vs1099 AND native descriptor engine', () => {
  const engine = createCalculatorEngine(descriptor);
  assert.ok(oracles.cases.length >= 34);
  for (const c of oracles.cases) {
    assert.equal(c.origin, 'independent-hand-calculation');
    const opt = { evaluationDate: c.evaluationDate };
    const a = calc.computeUsW2Vs1099(c.input, opt);
    assert.equal(a.ok, true, `calc.js failed on ${c.id}: ${a.reason}`);
    const bRes = engine.evaluate(c.input, opt);
    assert.ok(bRes && bRes.snapshot && bRes.snapshot.outputs, `descriptor engine failed on ${c.id}`);
    const b = bRes.snapshot.outputs;
    for (const [k, exp] of Object.entries(c.expected)) {
      if (typeof exp === 'number') {
        assert.strictEqual(typeof a[k], 'number', `calc.js type mismatch ${c.id}.${k} (got ${typeof a[k]})`);
        assert.strictEqual(a[k], exp, `calc.js mismatch ${c.id}.${k}`);
        assert.strictEqual(Number(b[k]), exp, `descriptor mismatch ${c.id}.${k}`);
      } else {
        assert.strictEqual(a[k], exp, `calc.js mismatch ${c.id}.${k}`);
        assert.strictEqual(b[k], exp, `descriptor mismatch ${c.id}.${k}`);
      }
    }
  }
});

test('Dual-layer input validation rejects malformed dates, out-of-window dates, grouped/3-decimal USD, and invalid enums', () => {
  const engine = createCalculatorEngine(descriptor);

  const badCases = [
    [{ ...BASE_DEFAULTS, annualCompUsd: '-1.00' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, annualCompUsd: '10000000.01' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, annualCompUsd: '100,000.00' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, annualCompUsd: '100000.123' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, filingStatus: 'hoh' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, healthMonthlyUsd: '-1.00' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, healthMonthlyUsd: '20000.01' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, matchPct: '100.01' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, ptoDays: '251' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, ptoDays: '25.5' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, adminPct: '90.01' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS }, '2026-02-30'],
    [{ ...BASE_DEFAULTS }, '2025-12-31'],
    [{ ...BASE_DEFAULTS }, '2027-01-01']
  ];

  for (const [inp, dt] of badCases) {
    assert.equal(calc.computeUsW2Vs1099(inp, { evaluationDate: dt }).ok, false, `calc.js should reject ${JSON.stringify(inp)} @ ${dt}`);
    assert.equal(engine.evaluate(inp, { evaluationDate: dt }).actionsAllowed, false, `native engine should reject ${JSON.stringify(inp)} @ ${dt}`);
  }
});

test('Shell CSV formula-injection guard, clean share URL, and V2 storage opt-in/clear invariants', () => {
  assert.equal(shell.escapeCsvCell('=1+1'), `"'=1+1"`);
  assert.equal(shell.escapeCsvCell('+SUM(A1)'), `"'+SUM(A1)"`);
  assert.equal(shell.getCleanShareUrl('us-w2-vs-1099', { protocol: 'file:', origin: 'null', pathname: '/x' }), 'https://peterkuo.github.io/us-w2-vs-1099/');
  assert.equal(shell.getCleanShareUrl('us-w2-vs-1099', { protocol: 'https:', origin: 'https://example.test', pathname: '/us-w2-vs-1099/' }), 'https://example.test/us-w2-vs-1099/');
  assert.equal(calc.isValidStateV2(null), false);
  assert.equal(calc.isValidStateV2({ ...BASE_DEFAULTS, filingStatus: 'invalid' }), false);
  assert.equal(calc.isValidStateV2(BASE_DEFAULTS), true);
  assert.equal(Object.keys(calc.PRESETS).length, 4);
  for (const [k, p] of Object.entries(calc.PRESETS)) {
    assert.equal(calc.computeUsW2Vs1099(p).ok, true, `Preset ${k} must evaluate cleanly`);
  }
});
