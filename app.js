'use strict';

const TAX_YEARS = {
  2026: { ssWageBase: 184500, label: '2026 IRS/SSA Social Security wage base ($184,500)' },
  2025: { ssWageBase: 176100, label: '2025 IRS/SSA Social Security wage base ($176,100)' }
};

const DEFAULTS = Object.freeze({
  salary: 120000,
  healthMonthly: 650,
  matchPct: 4,
  ptoDays: 25,
  adminPct: 15,
  taxYear: 2026,
  overhead: 0,
  scorpCost: 3000
});

const LIMITS = {
  salary: [0, 10000000],
  healthMonthly: [0, 20000],
  matchPct: [0, 100],
  ptoDays: [0, 250],
  adminPct: [0, 90],
  overhead: [0, 500000],
  scorpCost: [0, 50000]
};

function clampNumber(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function sanitizeInput(raw = {}) {
  const yearNum = Number(raw.taxYear);
  const taxYear = Object.hasOwn(TAX_YEARS, yearNum) ? yearNum : DEFAULTS.taxYear;
  return {
    salary: clampNumber(raw.salary, ...LIMITS.salary, DEFAULTS.salary),
    healthMonthly: clampNumber(raw.healthMonthly, ...LIMITS.healthMonthly, DEFAULTS.healthMonthly),
    matchPct: clampNumber(raw.matchPct, ...LIMITS.matchPct, DEFAULTS.matchPct),
    ptoDays: clampNumber(raw.ptoDays, ...LIMITS.ptoDays, DEFAULTS.ptoDays),
    adminPct: clampNumber(raw.adminPct, ...LIMITS.adminPct, DEFAULTS.adminPct),
    taxYear,
    overhead: clampNumber(raw.overhead, ...LIMITS.overhead, DEFAULTS.overhead),
    scorpCost: clampNumber(raw.scorpCost, ...LIMITS.scorpCost, DEFAULTS.scorpCost)
  };
}

function calculateBreakdown(raw = {}) {
  const input = sanitizeInput(raw);
  const yearMeta = TAX_YEARS[input.taxYear];
  const ssWageBase = yearMeta.ssWageBase;

  // Employer 7.65% FICA: 6.2% Social Security up to wage base + 1.45% Medicare on all wages.
  const ssTax = Math.min(input.salary, ssWageBase) * 0.062;
  const medicareTax = input.salary * 0.0145;
  const employerFica = ssTax + medicareTax;
  const ssCapped = input.salary > ssWageBase;

  const healthAnnual = input.healthMonthly * 12;
  const matchAnnual = input.salary * (input.matchPct / 100);
  const overheadAnnual = input.overhead;

  const targetGross = input.salary + employerFica + healthAnnual + matchAnnual + overheadAnnual;
  const grossDelta = targetGross - input.salary;

  // Billable hours: 2,080 nominal hours minus PTO (days * 8) and non-billable admin share.
  const nominalHours = 2080;
  const ptoHours = input.ptoDays * 8;
  const workableHours = Math.max(8, nominalHours - ptoHours);
  const adminHours = workableHours * (input.adminPct / 100);
  const billableHours = Math.max(1, workableHours - adminHours);
  const billableWeekly = billableHours / 52;

  const w2Hourly = input.salary / nominalHours;
  const breakEvenHourly = targetGross / billableHours;
  const multiplier = w2Hourly > 0 ? breakEvenHourly / w2Hourly : 0;

  // S-Corp Form 2553 threshold estimate on projected 1099 net profit (gross minus business overhead).
  const netProfit = Math.max(0, targetGross - overheadAnnual);
  const seTaxable = netProfit * 0.9235;
  const scheduleCSelfEmpTax = Math.min(seTaxable, ssWageBase) * 0.124 + seTaxable * 0.029;

  // Illustrative reasonable W-2 salary: 60% of net profit with $45k practical floor when net allows.
  const reasonableSalary = netProfit <= 0
    ? 0
    : Math.min(netProfit, Math.max(netProfit * 0.6, Math.min(netProfit, 45000)));
  const sCorpFica = Math.min(reasonableSalary, ssWageBase) * 0.124 + reasonableSalary * 0.029;
  const grossFicaSavings = Math.max(0, scheduleCSelfEmpTax - sCorpFica);
  const netScorpSavings = grossFicaSavings - input.scorpCost;

  let scorpTier = 'below';
  if (netProfit >= 110000 && netScorpSavings >= 2000) scorpTier = 'candidate';
  else if (netProfit >= 80000 && netScorpSavings > 0) scorpTier = 'near';

  return {
    input,
    ssWageBase,
    ssCapped,
    employerFica,
    healthAnnual,
    matchAnnual,
    overheadAnnual,
    targetGross,
    grossDelta,
    nominalHours,
    ptoHours,
    workableHours,
    adminHours,
    billableHours,
    billableWeekly,
    w2Hourly,
    breakEvenHourly,
    multiplier,
    netProfit,
    scheduleCSelfEmpTax,
    reasonableSalary,
    sCorpFica,
    grossFicaSavings,
    netScorpSavings,
    scorpTier
  };
}

function parseHashState(hash) {
  if (!hash || hash === '#') return null;
  const params = new URLSearchParams(String(hash).replace(/^#/, ''));
  const map = {
    salary: params.get('salary'),
    healthMonthly: params.get('health'),
    matchPct: params.get('match'),
    ptoDays: params.get('pto'),
    adminPct: params.get('admin'),
    taxYear: params.get('year'),
    overhead: params.get('overhead'),
    scorpCost: params.get('scorp')
  };
  const hasAny = Object.values(map).some(v => v !== null);
  if (!hasAny) return null;
  const parsed = {};
  for (const [key, val] of Object.entries(map)) {
    if (val !== null && val !== '') parsed[key] = Number(val);
  }
  return sanitizeInput(parsed);
}

function buildShareHash(input) {
  const params = new URLSearchParams({
    salary: String(Math.round(input.salary)),
    health: String(Math.round(input.healthMonthly)),
    match: String(input.matchPct),
    pto: String(Math.round(input.ptoDays)),
    admin: String(input.adminPct),
    year: String(input.taxYear)
  });
  if (input.overhead > 0) params.set('overhead', String(Math.round(input.overhead)));
  if (input.scorpCost !== DEFAULTS.scorpCost) params.set('scorp', String(Math.round(input.scorpCost)));
  return '#' + params.toString();
}

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);
  const storageKey = 'us-w2-vs-1099.state.v1';
  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  const toastText = el('toastText');
  const undoReset = el('undoReset');
  let toastTimer = 0;
  let lastSnapshot = null;

  const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const intFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const dec1 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const dec2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const fmt0 = n => usd0.format(Math.round(n));
  const fmt2 = n => usd2.format(n);

  function hideToast() {
    clearTimeout(toastTimer);
    if (!toast) return;
    toast.classList.remove('show');
    if (undoReset) undoReset.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }

  function showToast(message, options = {}) {
    if (!toast || !toastText) return;
    clearTimeout(toastTimer);
    toastText.textContent = String(message ?? '');
    if (undoReset) undoReset.hidden = !options.withUndo;
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(hideToast, options.durationMs ?? 1800);
  }

  function loadInitialState() {
    const fromHash = parseHashState(location.hash);
    if (fromHash) return fromHash;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return sanitizeInput(parsed);
      }
    } catch {}
    return { ...DEFAULTS };
  }

  function saveState(input) {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ schemaVersion: 1, ...input }));
    } catch {}
  }

  let state = loadInitialState();

  function syncInputs(input) {
    el('salary').value = String(input.salary);
    el('healthMonthly').value = String(input.healthMonthly);
    el('matchPct').value = String(input.matchPct);
    el('ptoDays').value = String(input.ptoDays);
    el('adminPct').value = String(input.adminPct);
    el('taxYear').value = String(input.taxYear);
    el('overhead').value = String(input.overhead);
    el('scorpCost').value = String(input.scorpCost);
  }

  function readInputs() {
    return sanitizeInput({
      salary: el('salary').value,
      healthMonthly: el('healthMonthly').value,
      matchPct: el('matchPct').value,
      ptoDays: el('ptoDays').value,
      adminPct: el('adminPct').value,
      taxYear: el('taxYear').value,
      overhead: el('overhead').value,
      scorpCost: el('scorpCost').value
    });
  }

  function render(calc) {
    const { input } = calc;
    el('hourlyRate').textContent = fmt2(calc.breakEvenHourly);
    el('targetGross').textContent = fmt0(calc.targetGross);
    el('grossDelta').textContent = '+' + fmt0(calc.grossDelta) + ' over W-2';
    el('multiplier').textContent = calc.w2Hourly > 0 ? dec2.format(calc.multiplier) + '×' : '—';
    el('w2Hourly').textContent = 'vs ' + fmt2(calc.w2Hourly) + '/hr W-2';
    el('billableHours').textContent = intFmt.format(Math.round(calc.billableHours)) + ' hrs';
    el('billableWeekly').textContent = dec1.format(calc.billableWeekly) + ' hrs/wk';

    for (const chip of document.querySelectorAll('[data-preset]')) {
      const match = Number(chip.dataset.preset) === Math.round(input.salary);
      chip.setAttribute('aria-pressed', match ? 'true' : 'false');
    }

    el('bridgeYearTag').textContent = input.taxYear + ' IRS cap';
    el('disclaimerCap').textContent = TAX_YEARS[input.taxYear].label;

    // Proportional cost segments
    const denom = Math.max(1, calc.targetGross);
    const segs = [
      ['barSalary', input.salary],
      ['barFica', calc.employerFica],
      ['barHealth', calc.healthAnnual],
      ['barMatch', calc.matchAnnual],
      ['barOverhead', calc.overheadAnnual]
    ];
    for (const [id, val] of segs) {
      const node = el(id);
      if (node) node.style.flexGrow = String(Math.max(0, val / denom));
    }
    el('legendOverhead').hidden = calc.overheadAnnual <= 0;
    el('bdOverheadRow').hidden = calc.overheadAnnual <= 0;

    el('bdSalary').textContent = fmt0(input.salary);
    el('bdFica').textContent = '+' + fmt0(calc.employerFica);
    el('bdFicaNote').textContent = calc.ssCapped
      ? '(6.2% SS capped at ' + fmt0(calc.ssWageBase) + ' + 1.45% Med)'
      : '(6.2% SS + 1.45% Medicare)';
    el('bdHealth').textContent = '+' + fmt0(calc.healthAnnual);
    el('bdMatch').textContent = '+' + fmt0(calc.matchAnnual);
    el('bdOverhead').textContent = '+' + fmt0(calc.overheadAnnual);
    el('bdTotal').textContent = fmt0(calc.targetGross);
    el('bdBillable').textContent = intFmt.format(Math.round(calc.billableHours)) + ' hrs';
    el('bdHoursNote').textContent = '(' + intFmt.format(calc.nominalHours) + ' − ' +
      intFmt.format(Math.round(calc.ptoHours)) + ' PTO − ' +
      intFmt.format(Math.round(calc.adminHours)) + ' admin)';

    // S-Corp threshold card
    const badge = el('scorpBadge');
    badge.dataset.tier = calc.scorpTier;
    if (calc.scorpTier === 'candidate') {
      badge.textContent = 'S-Corp candidate';
      el('scorpHeadline').textContent =
        'Net 1099 profit clears the practical ~$85k–$110k S-Corp threshold. Electing Form 2553 could save roughly ' +
        fmt0(calc.netScorpSavings) + '/yr in SE tax after payroll & filing costs.';
    } else if (calc.scorpTier === 'near') {
      badge.textContent = 'Near inflection';
      el('scorpHeadline').textContent =
        'Net profit sits near the ~$85k–$110k S-Corp inflection zone. Run exact state fees and QBI trade-offs with a CPA before electing Form 2553.';
    } else {
      badge.textContent = 'Below threshold';
      el('scorpHeadline').textContent =
        'Stay Sole Prop / LLC for now. At this net profit, estimated S-Corp payroll and 1120-S admin costs outweigh the FICA savings.';
    }

    el('scorpNetProfit').textContent = fmt0(calc.netProfit);
    el('scorpSeTax').textContent = fmt0(calc.scheduleCSelfEmpTax);
    el('scorpFicaTax').textContent = fmt0(calc.sCorpFica);
    el('scorpSalaryNote').textContent = '(on ' + fmt0(calc.reasonableSalary) + ' W-2 split)';
    el('scorpAdminNote').textContent = '(less ' + fmt0(input.scorpCost) + ' admin)';
    el('scorpSavings').textContent = (calc.netScorpSavings >= 0 ? '+' : '−') +
      fmt0(Math.abs(calc.netScorpSavings)) + ' / yr';
  }

  function update(persist = true) {
    state = readInputs();
    if (persist) saveState(state);
    render(calculateBreakdown(state));
  }

  function buildShareUrl(input) {
    const base = location.protocol === 'file:'
      ? 'https://peterkuo.github.io/us-w2-vs-1099/'
      : location.origin + location.pathname;
    return base + buildShareHash(input);
  }

  function buildSummaryText(calc) {
    const { input } = calc;
    const savingsLabel = calc.netScorpSavings > 0
      ? 'S-Corp est. net savings: +' + fmt0(calc.netScorpSavings) + '/yr'
      : 'S-Corp: Below threshold';
    return [
      'US W-2 vs 1099 Break-Even Summary (Estimate only)',
      'W-2 Salary: ' + fmt0(input.salary) + '/yr (' + fmt2(calc.w2Hourly) + '/hr nominal)',
      'Break-Even 1099 Rate: ' + fmt2(calc.breakEvenHourly) + '/hr (' + dec2.format(calc.multiplier) + '×)',
      'Target 1099 Gross: ' + fmt0(calc.targetGross) + '/yr across ' +
        intFmt.format(Math.round(calc.billableHours)) + ' billable hrs (' +
        Math.round(input.ptoDays) + ' PTO days, ' + input.adminPct + '% admin)',
      'Includes: Employer FICA ' + fmt0(calc.employerFica) + ', Health ' + fmt0(calc.healthAnnual) +
        ', 401(k) Match ' + fmt0(calc.matchAnnual) + (calc.overheadAnnual > 0 ? ', Overhead ' + fmt0(calc.overheadAnnual) : ''),
      savingsLabel,
      buildShareUrl(input)
    ].join('\n');
  }

  async function copyText(text) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {}
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  // Version display & feedback link setup
  const releaseStr = typeof RELEASE === 'string' ? RELEASE : 'v001';
  el('version').textContent = releaseStr + ' · Beta by TaiOne';
  const activeVersion = el('activeVersion');
  if (activeVersion) activeVersion.textContent = releaseStr;
  const fb = el('feedback');
  if (fb) {
    const params = new URLSearchParams({ app: 'us-w2-vs-1099', v: releaseStr, lang: 'en' });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }

  // Wire controls
  for (const id of ['salary', 'healthMonthly', 'matchPct', 'ptoDays', 'adminPct', 'overhead', 'scorpCost']) {
    el(id).addEventListener('input', () => update(true));
  }
  el('taxYear').addEventListener('change', () => update(true));

  for (const chip of document.querySelectorAll('[data-preset]')) {
    chip.addEventListener('click', () => {
      el('salary').value = chip.dataset.preset;
      update(true);
    });
  }

  el('copySummary').addEventListener('click', async () => {
    const calc = calculateBreakdown(state);
    const copied = await copyText(buildSummaryText(calc));
    showToast(copied ? 'Summary copied to clipboard' : 'Summary ready (' + fmt2(calc.breakEvenHourly) + '/hr)');
  });

  el('shareCalc').addEventListener('click', async () => {
    const calc = calculateBreakdown(state);
    const url = buildShareUrl(calc.input);
    const summary = 'Break-even 1099 rate for a ' + fmt0(calc.input.salary) + ' W-2: ' +
      fmt2(calc.breakEvenHourly) + '/hr (' + fmt0(calc.targetGross) + '/yr).';
    if (location.protocol !== 'file:' && location.hash !== buildShareHash(calc.input)) {
      try { history.replaceState(null, '', buildShareHash(calc.input)); } catch {}
    }
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'W-2 vs 1099 True Rate Calc',
          text: summary,
          url
        });
        showToast('Calculation shared');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    const copied = await copyText(summary + '\n' + url);
    showToast(copied ? 'Share link & summary copied' : 'Link updated in address bar');
  });

  el('resetCalc').addEventListener('click', () => {
    lastSnapshot = { ...state };
    state = { ...DEFAULTS };
    syncInputs(state);
    saveState(state);
    if (location.protocol !== 'file:' && location.hash) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch {}
    }
    render(calculateBreakdown(state));
    showToast('Reset to defaults', { withUndo: true, durationMs: 4500 });
  });

  undoReset.addEventListener('click', () => {
    if (!lastSnapshot) return;
    state = { ...lastSnapshot };
    lastSnapshot = null;
    syncInputs(state);
    saveState(state);
    render(calculateBreakdown(state));
    showToast('Previous values restored');
  });

  el('help').addEventListener('click', () => dialog.showModal());

  // Keyboard shortcuts: '?' opens Help when not typing in a field; Esc closes dialog naturally.
  document.addEventListener('keydown', event => {
    if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const active = document.activeElement;
      if (active && active.matches('input, select, textarea')) return;
      if (!dialog.open) {
        event.preventDefault();
        dialog.showModal();
      }
    }
  });

  window.addEventListener('error', () => {
    showToast('Calculation error — tap Reset if needed', { durationMs: 3200 });
  });

  window.addEventListener('unhandledrejection', () => {
    showToast('Action could not complete offline', { durationMs: 2600 });
  });

  syncInputs(state);
  render(calculateBreakdown(state));
}

if (typeof module !== 'undefined') {
  module.exports = { TAX_YEARS, DEFAULTS, sanitizeInput, calculateBreakdown, parseHashState, buildShareHash };
}

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
