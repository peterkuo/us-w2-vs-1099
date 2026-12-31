/* Auto-generated single-engine calc.js by webapp-kit/tools/compile-calc.mjs (v1.2).
 * Source of truth: tools/calculator-kit/descriptor.json -> calc-descriptor.js + calc-kit.js.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.usW2Vs1099Calc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, (root) => {
  'use strict';

  const CK = (typeof module === 'object' && module.exports)
    ? require('./calc-kit.js')
    : root.CalculatorKit;
  const DESC = (typeof module === 'object' && module.exports)
    ? require('./calc-descriptor.js')
    : root.CalculatorDescriptor;

  if (!CK || !DESC) {
    throw new Error('us-w2-vs-1099: calc-kit.js and calc-descriptor.js must be loaded before calc.js');
  }

  const engine = CK.createCalculatorEngine(DESC);

  const LAW_META = Object.freeze({
    ruleSetId: "us-irs-w2-1099-2026",
    region: "US",
    taxYear: 2026,
    effectiveFrom: "2026-01-01",
    effectiveTo: "2026-12-31",
    reviewDue: "2027-01-15",
    authority: "IRS & SSA 2026 FICA / SECA (IRC §§ 1401, 164(f), 3101) & Section 199A QBI",
    officialUrl: "https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes",
    currency: "USD",
    timeZone: "America/New_York"
  });

  const STORAGE_KEYS = Object.freeze({
    stateV2: 'us-w2-vs-1099-state-v2',
    mirrorV2: 'us-w2-vs-1099-mirror-v2',
    optIn: 'us-w2-vs-1099-optin-v2',
    optInGen: 'us-w2-vs-1099-optingen-v2',
    lang: 'us-w2-vs-1099-lang-v1'
  });

  const DEFAULTS = Object.freeze({
  "annualCompUsd": "100000.00",
  "filingStatus": "single",
  "healthMonthlyUsd": "650.00",
  "matchPct": "4.00",
  "ptoDays": "25",
  "adminPct": "15.00"
});

  const PRESETS = Object.freeze({
  "comp100k": {
    "annualCompUsd": "100000.00",
    "filingStatus": "single",
    "healthMonthlyUsd": "650.00",
    "matchPct": "4.00",
    "ptoDays": "25",
    "adminPct": "15.00"
  },
  "comp200k": {
    "annualCompUsd": "200000.00",
    "filingStatus": "single",
    "healthMonthlyUsd": "650.00",
    "matchPct": "4.00",
    "ptoDays": "25",
    "adminPct": "15.00"
  },
  "comp250kMfj": {
    "annualCompUsd": "250000.00",
    "filingStatus": "mfj",
    "healthMonthlyUsd": "900.00",
    "matchPct": "5.00",
    "ptoDays": "20",
    "adminPct": "15.00"
  },
  "comp60k": {
    "annualCompUsd": "60000.00",
    "filingStatus": "single",
    "healthMonthlyUsd": "450.00",
    "matchPct": "3.00",
    "ptoDays": "20",
    "adminPct": "10.00"
  }
});

  const DEFAULT_EVAL_DATE = '2026-06-01';

  function createDefaultRuntimeState() {
    return { ...DEFAULTS };
  }

  function normalizeOutputVal(v) {
    if (typeof v === 'bigint') {
      const n = Number(v);
      return Number.isSafeInteger(n) ? n : v.toString();
    }
    return v;
  }

  function evaluate(input, options) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      return { ok: false, reason: 'invalid-input', errorField: null, errors: [] };
    }
    const evalDate = (options && Object.prototype.hasOwnProperty.call(options, 'evaluationDate') && options.evaluationDate !== undefined)
      ? options.evaluationDate
      : DEFAULT_EVAL_DATE;

    const res = engine.evaluate(input, { evaluationDate: evalDate });
    if (!res || !res.actionsAllowed) {
      const firstErr = Array.isArray(res?.errors) && res.errors.length ? res.errors[0] : null;
      return {
        ok: false,
        reason: res?.reason || firstErr?.code || 'validation-error',
        errorField: res?.errorField || firstErr?.field || (res?.reason === 'invalid-evaluation-date' ? 'evaluationDate' : null),
        errors: res?.errors || []
      };
    }

    const out = {
      ok: true,
      ruleSetId: res.snapshot.ruleSetId,
      evaluationDate: res.snapshot.evaluationDate
    };
    for (const [k, v] of Object.entries(res.snapshot.outputs || {})) {
      out[k] = normalizeOutputVal(v);
    }
    return out;
  }

  function evaluateRuntimeWithDrafts(state, drafts, options) {
    const merged = { ...(state || DEFAULTS), ...(drafts || {}) };
    return evaluate(merged, options);
  }

  function isValidStateV2(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
    for (const k of Object.keys(DEFAULTS)) {
      if (!Object.prototype.hasOwnProperty.call(raw, k)) return false;
      if (typeof raw[k] !== 'string' && typeof raw[k] !== 'number') return false;
    }
    return evaluate(raw).ok === true;
  }

  return Object.freeze({
    LAW_META,
    STORAGE_KEYS,
    DEFAULTS,
    PRESETS,
    DEFAULT_EVAL_DATE,
    createDefaultRuntimeState,
    isValidStateV2,
    compute: evaluate,
    computeUsW2Vs1099: evaluate,
    evaluateRuntimeWithDrafts
  });
});
