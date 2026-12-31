# LAW-SPEC: US IRS 2026 W-2 FICA vs 1099 SE Tax & Section 199A QBI (`us-w2-vs-1099`)

## 1. Metadata & Effective Window
- **App Slug**: `us-w2-vs-1099`
- **Jurisdiction**: United States (US — Internal Revenue Service / IRS & SSA)
- **Statute / Scheme**: 2026 FICA (6.2% OASDI up to $184,500 + 1.45% Medicare) vs 1099 SECA (92.35% Base: 12.4% OASDI up to $184,500 + 2.9% Medicare, 50% SE Tax Deduction) & IRC Sec. 199A QBI (20% Deduction; 2026 Phase-Out $201,750 Single / $403,500 MFJ)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: USD ($); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `DRAFT`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Internal Revenue Service (IRS) & SSA | 2026 FICA & Self-Employment Tax ($184,500 OASDI Wage Base, 7.65% W-2 vs 15.3% SECA on 92.35%) | https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes |
| S2 | Internal Revenue Service (IRS) | Qualified Business Income Deduction (IRC Sec. 199A — 20% Deduction, 2026 Thresholds $201,750 Single / $403,500 MFJ) | https://www.irs.gov/newsroom/qualified-business-income-deduction |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `annualCompUsd` | number | `>= 0` | `100000` | Gross W-2 wage or net 1099 Schedule C profit compared side-by-side in USD. |

### 3.2 Core Statutory Constants (2026, S1, S2)
1. **2026 Social Security Wage Base**: **`$184,500`**.
2. **W-2 Employee FICA**: `min(w2, 184500) * 0.062 + w2 * 0.0145` (max SS = `$11,439.00`; QBI = `$0`).
3. **1099 SE Tax & 50% Deduction**: `seBase = net1099 * 0.9235`; `seTax = min(seBase, 184500) * 0.124 + seBase * 0.029`; `halfSeDed = seTax * 0.50`.
4. **2026 Section 199A QBI Deduction**: `20%` of `(net1099 - halfSeDed)` when taxable income is below 2026 threshold (`$201,750` single / `$403,500` MFJ); W-2 wages ineligible (`$0`).

### 3.3 Exact Calculation Algorithm
```text
w2FicaUsd = round2(min(annualCompUsd, 184500) * 0.062 + annualCompUsd * 0.0145)
seBase = round2(annualCompUsd * 0.9235)
c1099SeTaxUsd = round2(min(seBase, 184500) * 0.124 + seBase * 0.029)
halfSeDedUsd = round2(c1099SeTaxUsd * 0.5)
qbiDedUsd = round2(max(0, annualCompUsd - halfSeDedUsd) * 0.20)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (W-2 $100,000 -> SS $6,200 + Med $1,450 = $7,650.00 FICA, QBI $0)**: `annualCompUsd=100000, w2FicaUsd=7650, w2QbiUsd=0` (S1, S2).
2. **Case 2 (W-2 $200,000 -> SS capped $11,439 + Med $2,900 = $14,339.00 base FICA)**: `annualCompUsd=200000, w2FicaUsd=14339` (S1).
3. **Case 3 (1099 $100,000 net -> SE base $92,350 -> SE tax $14,129.55, 50% ded $7,064.78)**: `annualCompUsd=100000, c1099SeTaxUsd=14129.55, halfSeDedUsd=7064.78` (S1).
4. **Case 4 (1099 $100,000 net below $201,750 -> 20% QBI on $92,935.22 = $18,587.04)**: `annualCompUsd=100000, qbiDedUsd=18587.04` (S2).
5. **Case 5 (1099 $200,000 net -> SE base $184,700 -> SS capped $22,878.00 + Med $5,356.30 = $28,234.30)**: `annualCompUsd=200000, c1099SeTaxUsd=28234.3` (S1).

## 5. Uncertainties & Open Questions
- Runtime audit (`MISMATCH`, `HIGH`): `app.js` (lines 3-6, 55-58) matches the 2026 `$184,500` SS cap and W-2 FICA (`$7,650` at `$100k`, `$14,339` at `$200k`), but lines 81-84 run SE tax on grossed-up `targetGross` instead of standalone `annualCompUsd` (`$14,129.55`/`$28,234.30`) and omit the 50% SE deduction (`$7,064.78`) and Section 199A 20% QBI (`$18,587.04`, `$201,750`/`$403,500` thresholds).

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified US IRS 2026 W-2 FICA vs 1099 SE tax ($184,500 SS cap) and Section 199A 20% QBI deduction ($201,750/$403,500 thresholds) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `implementation-bug` | R0 runtime audit found MISMATCH (HIGH): app.js matches 2026 $184,500 SS cap and W-2 FICA (Cases 1-2) but computes SE tax on grossed-up targetGross and omits 50% SE deduction and Sec. 199A 20% QBI (Cases 3-5). | S1, S2 |
