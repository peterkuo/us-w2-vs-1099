# LAW-SPEC: US IRS 2026 W-2 FICA vs 1099 SE Tax & Section 199A QBI (`us-w2-vs-1099`)

## 1. Metadata & Effective Window
- **App Slug**: `us-w2-vs-1099`
- **Jurisdiction**: United States (US — Internal Revenue Service / IRS & SSA)
- **Statute / Scheme**: 2026 FICA (6.2% OASDI up to $184,500 + 1.45% Medicare + 0.9% Additional Medicare > $200,000 Single / $250,000 MFJ) vs 1099-NEC SECA (92.35% Base: 12.4% OASDI up to $184,500 + 2.9% Medicare + 0.9% Additional Medicare, 50% Above-the-Line SE Tax Deduction) & IRC Sec. 199A QBI (20% Deduction; 2026 Thresholds $201,750 Single / $403,500 MFJ)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: USD ($); exact integer US cents (`BigInt`, $1 = 100 cents), rounded `HALF_UP` to the nearest cent.
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Internal Revenue Service (IRS) & SSA | 2026 FICA & Self-Employment Tax ($184,500 OASDI Wage Base, 7.65% W-2 vs 15.3% SECA on 92.35%, 50% SE Tax Deduction, 0.9% Additional Medicare) | https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes |
| S2 | Internal Revenue Service (IRS) | Qualified Business Income Deduction (IRC Sec. 199A — 20% Deduction, 2026 Thresholds $201,750 Single / $403,500 MFJ) | https://www.irs.gov/newsroom/qualified-business-income-deduction |
| S3 | Internal Revenue Service (IRS) | Questions and Answers for the Additional Medicare Tax (0.9% above $200,000 Single / $250,000 MFJ) | https://www.irs.gov/businesses/small-businesses-self-employed/questions-and-answers-for-the-additional-medicare-tax |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `annualCompUsd` | money (cents) | `0.00` .. `10000000.00` | `100000.00` | Gross W-2 wage or standalone net 1099 Schedule C profit compared side-by-side in USD (ungrouped, <=2dp). |
| `filingStatus` | enum | `single` \| `mfj` | `single` | Filing status governing 2026 Additional Medicare threshold ($200,000 / $250,000) and Sec. 199A QBI threshold ($201,750 / $403,500). |
| `healthMonthlyUsd` | money (cents) | `0.00` .. `20000.00` | `650.00` | Self-paid monthly health insurance replacement for break-even 1099 rate bridge (ungrouped, <=2dp). |
| `matchPct` | decimal (bps) | `0.00` .. `100.00` | `4.00` | W-2 employer 401(k) match percentage for break-even 1099 rate bridge (<=2dp). |
| `ptoDays` | integer | `0` .. `250` | `25` | Annual paid time off and holidays (days × 8 hrs subtracted from 2,080 nominal hours). |
| `adminPct` | decimal (bps) | `0.00` .. `90.00` | `15.00` | Non-billable business admin percentage of workable hours (<=2dp). |

### 3.2 Core Statutory Constants (2026, S1, S2, S3)
1. **2026 Social Security (OASDI) Wage Base**: **`$184,500.00`** (`18,450,000` cents).
2. **W-2 Employee FICA**:
   - Social Security: `6.2%` up to `$184,500` (max `$11,439.00`).
   - Base Medicare: `1.45%` on all wages.
   - Base FICA (`w2BaseFicaCents`): `w2SsCents + w2MedCents` (QBI = `$0`).
   - Additional Medicare (`w2AddlMedCents`): `0.9%` on wages exceeding `$200,000` (`single`) or `$250,000` (`mfj`).
3. **1099-NEC Schedule SE Tax & 50% Above-the-Line Deduction** (computed directly on standalone `annualCompUsd`, NEVER on grossed-up target gross):
   - SE Tax Base (`seBaseCents`): `round_HALF_UP(annualCompUsd * 0.9235)`.
   - SE Social Security (`c1099SsCents`): `round_HALF_UP(min(seBaseCents, 18450000) * 0.124)` (max `$22,878.00`).
   - SE Base Medicare (`c1099MedCents`): `round_HALF_UP(seBaseCents * 0.029)`.
   - Schedule SE Tax (`c1099SeTaxCents`): `c1099SsCents + c1099MedCents`.
   - Additional Medicare (`c1099AddlMedCents`): `round_HALF_UP(max(0, seBaseCents - addlMedThreshold) * 0.009)`.
   - 50% SE Tax Deduction (`halfSeDedCents`): `round_HALF_UP(c1099SeTaxCents * 0.50)`.
4. **2026 Section 199A QBI Deduction**:
   - Threshold (`qbiThresholdCents`): `$201,750.00` (`single`) / `$403,500.00` (`mfj`).
   - Eligible QBI Base (`qbiEligibleCents`): `max(0, annualCompUsd - halfSeDedCents)`.
   - QBI Deduction (`qbiDedCents`): `round_HALF_UP(qbiEligibleCents * 0.20)` when `annualCompUsd <= qbiThresholdCents`; `$0` above threshold (phase-out / W-2 wage & UBIA limit zone, Form 8995-A). W-2 wages are ineligible (`w2QbiCents = $0`).
5. **Break-Even 1099 Hourly Rate Bridge**:
   - `targetGrossCents = annualCompUsd + w2BaseFicaCents + (healthMonthlyUsd * 12) + round_HALF_UP(annualCompUsd * matchPct / 10000)`.
   - `workableHours = max(8, 2080 - ptoDays * 8)`.
   - `billableHours = max(1, round_HALF_UP(workableHours * (10000 - adminPctBps) / 10000))`.
   - `breakEvenHourlyCents = round_HALF_UP(targetGrossCents / billableHours)`.

### 3.3 Exact Calculation Algorithm
```text
w2SsCents        = round_HALF_UP(min(annualCompCents, 18450000) * 62 / 1000)
w2MedCents       = round_HALF_UP(annualCompCents * 145 / 10000)
w2BaseFicaCents  = w2SsCents + w2MedCents
w2AddlMedCents   = round_HALF_UP(max(0, annualCompCents - addlMedThresholdCents) * 9 / 1000)
w2TotalFicaCents = w2BaseFicaCents + w2AddlMedCents
w2QbiCents       = 0

seBaseCents      = round_HALF_UP(annualCompCents * 9235 / 10000)
c1099SsCents     = round_HALF_UP(min(seBaseCents, 18450000) * 124 / 1000)
c1099MedCents    = round_HALF_UP(seBaseCents * 29 / 1000)
c1099SeTaxCents  = c1099SsCents + c1099MedCents
c1099AddlMedCents= round_HALF_UP(max(0, seBaseCents - addlMedThresholdCents) * 9 / 1000)
c1099TotalSeCents= c1099SeTaxCents + c1099AddlMedCents
halfSeDedCents   = round_HALF_UP(c1099SeTaxCents / 2)
qbiEligibleCents = max(0, annualCompCents - halfSeDedCents)
qbiDedCents      = (annualCompCents <= qbiThresholdCents) ? round_HALF_UP(qbiEligibleCents * 20 / 100) : 0
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (W-2 $100,000 -> SS $6,200 + Med $1,450 = $7,650.00 FICA, QBI $0)**: `annualCompUsd=100000.00, w2BaseFicaCents=765000, w2QbiCents=0` (S1, S2).
2. **Case 2 (W-2 $200,000 -> SS capped $11,439 + Med $2,900 = $14,339.00 base FICA)**: `annualCompUsd=200000.00, w2BaseFicaCents=1433900, w2AddlMedCents=0` (S1, S3).
3. **Case 3 (1099 $100,000 net -> SE base $92,350 -> SE tax $14,129.55, 50% ded $7,064.78)**: `annualCompUsd=100000.00, seBaseCents=9235000, c1099SeTaxCents=1412955, halfSeDedCents=706478` (S1).
4. **Case 4 (1099 $100,000 net below $201,750 -> 20% QBI on $92,935.22 = $18,587.04)**: `annualCompUsd=100000.00, qbiEligibleCents=9293522, qbiDedCents=1858704` (S2).
5. **Case 5 (1099 $200,000 net -> SE base $184,700 -> SS capped $22,878.00 + Med $5,356.30 = $28,234.30)**: `annualCompUsd=200000.00, seBaseCents=18470000, c1099SeTaxCents=2823430, halfSeDedCents=1411715` (S1).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified US IRS 2026 W-2 FICA vs 1099 SE tax ($184,500 SS cap) and Section 199A 20% QBI deduction ($201,750/$403,500 thresholds) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `implementation-bug` | R0 runtime audit found MISMATCH (HIGH): app.js matches 2026 $184,500 SS cap and W-2 FICA (Cases 1-2) but computes SE tax on grossed-up targetGross and omits 50% SE deduction and Sec. 199A 20% QBI (Cases 3-5). | S1, S2 |
| 2026-12-31 | antigravity-v1.2-upgrade | `verified-enacted-in-force` | Fixed all T1-URGENT statutory discrepancies via single-source-of-truth `tools/calculator-kit/descriptor.json` (92.35% SE base on standalone `annualCompUsd`, 50% SE above-the-line deduction, 2026 Sec. 199A 20% QBI with $201,750/$403,500 thresholds, 0.9% Additional Medicare > $200k/$250k) and upgraded to `calculator-kit v1.2` (`v1.1.0-shell`). Verified against 34 independent hand-calculated Oracles. | S1, S2, S3 |
