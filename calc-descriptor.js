'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "us-w2-vs-1099",
  "revision": "1.2.0",
  "mode": "production",
  "templates": [
    "A",
    "B",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "US",
    "jurisdiction": "United States",
    "taxYear": 2026,
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-15",
    "authority": "IRS & SSA 2026 FICA / SECA (IRC §§ 1401, 164(f), 3101) & Section 199A QBI",
    "officialUrl": "https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes",
    "checkedAt": "2026-12-31",
    "timeZone": "America/New_York",
    "sources": [
      "IRS & SSA 2026 FICA & Self-Employment Tax: $184,500 OASDI wage base, 6.2% SS + 1.45% Medicare W-2 vs 12.4% SS + 2.9% Medicare on 92.35% net 1099 earnings, 50% SE tax above-the-line deduction.",
      "IRS IRC Section 199A Qualified Business Income Deduction: 20% of (net 1099 - 50% SE deduction) below 2026 thresholds ($201,750 Single / $403,500 MFJ); W-2 wages ineligible ($0).",
      "IRS Additional Medicare Tax: 0.9% on wages or 92.35% SE earnings above $200,000 (Single) or $250,000 (MFJ)."
    ],
    "exclusions": [
      "Excludes federal/state ordinary income tax brackets, S-Corp (Form 2553) reasonable-salary splits, and state franchise taxes.",
      "Above the 2026 Sec. 199A threshold ($201,750 Single / $403,500 MFJ), displays $0 conservative QBI; non-SSTB businesses with W-2 wages or UBIA may still qualify via Form 8995-A."
    ],
    "assumptions": [
      "All USD amounts are parsed in exact integer US cents (BigInt, $1 = 100 cents) and percentages in basis points (0.01% = 1 bp) with HALF_UP rounding.",
      "1099 SE tax, 50% SE deduction, and 20% QBI are computed directly on standalone annualCompUsd (Schedule C net profit), not on grossed-up break-even billing."
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "ruleSets": [
    {
      "id": "us-irs-w2-1099-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "us2026"
    }
  ],
  "format": {
    "currency": "USD",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "annualCompUsd",
      "type": "money",
      "min": "0",
      "max": "1000000000",
      "default": "100000.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "filingStatus",
      "type": "enum",
      "options": [
        "single",
        "mfj"
      ],
      "default": "single",
      "privacy": "private",
      "required": true
    },
    {
      "id": "healthMonthlyUsd",
      "type": "money",
      "min": "0",
      "max": "2000000",
      "default": "650.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "matchPct",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "10000",
      "default": "4.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "ptoDays",
      "type": "integer",
      "min": "0",
      "max": "250",
      "default": "25",
      "privacy": "private",
      "required": true
    },
    {
      "id": "adminPct",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "9000",
      "default": "15.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    }
  ],
  "params": {
    "us2026": {
      "zero": "0",
      "one": "1",
      "two": "2",
      "eight": "8",
      "twelve": "12",
      "twenty": "20",
      "hundred": "100",
      "thousand": "1000",
      "tenThousand": "10000",
      "nominalHours": "2080",
      "ssWageBaseCents": "18450000",
      "w2SsRatePer1000": "62",
      "w2MedRateBps": "145",
      "seBaseFactorBps": "9235",
      "seSsRatePer1000": "124",
      "seMedRatePer1000": "29",
      "addlMedRatePer1000": "9",
      "addlMedSingleCents": "20000000",
      "addlMedMfjCents": "25000000",
      "qbiSingleCents": "20175000",
      "qbiMfjCents": "40350000"
    }
  },
  "nodes": [
    {
      "id": "zero",
      "op": "math.add",
      "args": [
        "$p.zero",
        "$p.zero"
      ]
    },
    {
      "id": "isMfj",
      "op": "logic.eq",
      "args": [
        "$in.filingStatus",
        {
          "literal": "mfj"
        }
      ]
    },
    {
      "id": "addlMedThresholdRaw",
      "op": "logic.if",
      "args": [
        "$n.isMfj",
        "$p.addlMedMfjCents",
        "$p.addlMedSingleCents"
      ]
    },
    {
      "id": "addlMedThresholdCents",
      "op": "math.add",
      "args": [
        "$n.addlMedThresholdRaw",
        "$p.zero"
      ]
    },
    {
      "id": "qbiThresholdRaw",
      "op": "logic.if",
      "args": [
        "$n.isMfj",
        "$p.qbiMfjCents",
        "$p.qbiSingleCents"
      ]
    },
    {
      "id": "qbiThresholdCents",
      "op": "math.add",
      "args": [
        "$n.qbiThresholdRaw",
        "$p.zero"
      ]
    },
    {
      "id": "isSsCapped",
      "op": "logic.gt",
      "args": [
        "$in.annualCompUsd",
        "$p.ssWageBaseCents"
      ]
    },
    {
      "id": "w2SsBaseCents",
      "op": "math.min",
      "args": [
        "$in.annualCompUsd",
        "$p.ssWageBaseCents"
      ]
    },
    {
      "id": "w2SsCents",
      "op": "math.mulDivRound",
      "rounding": "HALF_UP",
      "args": [
        "$n.w2SsBaseCents",
        "$p.w2SsRatePer1000",
        "$p.thousand"
      ]
    },
    {
      "id": "w2MedCents",
      "op": "math.mulDivRound",
      "rounding": "HALF_UP",
      "args": [
        "$in.annualCompUsd",
        "$p.w2MedRateBps",
        "$p.tenThousand"
      ]
    },
    {
      "id": "w2BaseFicaCents",
      "op": "math.add",
      "args": [
        "$n.w2SsCents",
        "$n.w2MedCents"
      ]
    },
    {
      "id": "w2AddlMedExcessRaw",
      "op": "math.sub",
      "args": [
        "$in.annualCompUsd",
        "$n.addlMedThresholdCents"
      ]
    },
    {
      "id": "w2AddlMedExcess",
      "op": "math.max",
      "args": [
        "$n.zero",
        "$n.w2AddlMedExcessRaw"
      ]
    },
    {
      "id": "w2AddlMedCents",
      "op": "math.mulDivRound",
      "rounding": "HALF_UP",
      "args": [
        "$n.w2AddlMedExcess",
        "$p.addlMedRatePer1000",
        "$p.thousand"
      ]
    },
    {
      "id": "w2TotalFicaCents",
      "op": "math.add",
      "args": [
        "$n.w2BaseFicaCents",
        "$n.w2AddlMedCents"
      ]
    },
    {
      "id": "w2QbiCents",
      "op": "math.add",
      "args": [
        "$p.zero",
        "$p.zero"
      ]
    },
    {
      "id": "seBaseCents",
      "op": "math.mulDivRound",
      "rounding": "HALF_UP",
      "args": [
        "$in.annualCompUsd",
        "$p.seBaseFactorBps",
        "$p.tenThousand"
      ]
    },
    {
      "id": "isSeSsCapped",
      "op": "logic.gt",
      "args": [
        "$n.seBaseCents",
        "$p.ssWageBaseCents"
      ]
    },
    {
      "id": "c1099SsBaseCents",
      "op": "math.min",
      "args": [
        "$n.seBaseCents",
        "$p.ssWageBaseCents"
      ]
    },
    {
      "id": "c1099SsCents",
      "op": "math.mulDivRound",
      "rounding": "HALF_UP",
      "args": [
        "$n.c1099SsBaseCents",
        "$p.seSsRatePer1000",
        "$p.thousand"
      ]
    },
    {
      "id": "c1099MedCents",
      "op": "math.mulDivRound",
      "rounding": "HALF_UP",
      "args": [
        "$n.seBaseCents",
        "$p.seMedRatePer1000",
        "$p.thousand"
      ]
    },
    {
      "id": "c1099SeTaxCents",
      "op": "math.add",
      "args": [
        "$n.c1099SsCents",
        "$n.c1099MedCents"
      ]
    },
    {
      "id": "c1099AddlMedExcessRaw",
      "op": "math.sub",
      "args": [
        "$n.seBaseCents",
        "$n.addlMedThresholdCents"
      ]
    },
    {
      "id": "c1099AddlMedExcess",
      "op": "math.max",
      "args": [
        "$n.zero",
        "$n.c1099AddlMedExcessRaw"
      ]
    },
    {
      "id": "c1099AddlMedCents",
      "op": "math.mulDivRound",
      "rounding": "HALF_UP",
      "args": [
        "$n.c1099AddlMedExcess",
        "$p.addlMedRatePer1000",
        "$p.thousand"
      ]
    },
    {
      "id": "c1099TotalSeTaxCents",
      "op": "math.add",
      "args": [
        "$n.c1099SeTaxCents",
        "$n.c1099AddlMedCents"
      ]
    },
    {
      "id": "halfSeDedCents",
      "op": "math.divRound",
      "rounding": "HALF_UP",
      "args": [
        "$n.c1099SeTaxCents",
        "$p.two"
      ]
    },
    {
      "id": "qbiEligibleRaw",
      "op": "math.sub",
      "args": [
        "$in.annualCompUsd",
        "$n.halfSeDedCents"
      ]
    },
    {
      "id": "qbiEligibleCents",
      "op": "math.max",
      "args": [
        "$n.zero",
        "$n.qbiEligibleRaw"
      ]
    },
    {
      "id": "isBelowQbiThreshold",
      "op": "logic.lte",
      "args": [
        "$in.annualCompUsd",
        "$n.qbiThresholdCents"
      ]
    },
    {
      "id": "qbiFullCents",
      "op": "math.mulDivRound",
      "rounding": "HALF_UP",
      "args": [
        "$n.qbiEligibleCents",
        "$p.twenty",
        "$p.hundred"
      ]
    },
    {
      "id": "qbiDedCents",
      "op": "logic.if",
      "args": [
        "$n.isBelowQbiThreshold",
        "$n.qbiFullCents",
        "$n.zero"
      ]
    },
    {
      "id": "total1099TaxDedCents",
      "op": "math.add",
      "args": [
        "$n.halfSeDedCents",
        "$n.qbiDedCents"
      ]
    },
    {
      "id": "extraSeTaxCents",
      "op": "math.sub",
      "args": [
        "$n.c1099TotalSeTaxCents",
        "$n.w2TotalFicaCents"
      ]
    },
    {
      "id": "healthAnnualCents",
      "op": "math.mul",
      "args": [
        "$in.healthMonthlyUsd",
        "$p.twelve"
      ]
    },
    {
      "id": "matchAnnualCents",
      "op": "math.mulDivRound",
      "rounding": "HALF_UP",
      "args": [
        "$in.annualCompUsd",
        "$in.matchPct",
        "$p.tenThousand"
      ]
    },
    {
      "id": "targetCompPlusFica",
      "op": "math.add",
      "args": [
        "$in.annualCompUsd",
        "$n.w2BaseFicaCents"
      ]
    },
    {
      "id": "targetPlusHealth",
      "op": "math.add",
      "args": [
        "$n.targetCompPlusFica",
        "$n.healthAnnualCents"
      ]
    },
    {
      "id": "targetGrossCents",
      "op": "math.add",
      "args": [
        "$n.targetPlusHealth",
        "$n.matchAnnualCents"
      ]
    },
    {
      "id": "ptoHours",
      "op": "math.mul",
      "args": [
        "$in.ptoDays",
        "$p.eight"
      ]
    },
    {
      "id": "workableHoursRaw",
      "op": "math.sub",
      "args": [
        "$p.nominalHours",
        "$n.ptoHours"
      ]
    },
    {
      "id": "workableHours",
      "op": "math.max",
      "args": [
        "$p.eight",
        "$n.workableHoursRaw"
      ]
    },
    {
      "id": "billableShareBps",
      "op": "math.sub",
      "args": [
        "$p.tenThousand",
        "$in.adminPct"
      ]
    },
    {
      "id": "billableHoursRaw",
      "op": "math.mulDivRound",
      "rounding": "HALF_UP",
      "args": [
        "$n.workableHours",
        "$n.billableShareBps",
        "$p.tenThousand"
      ]
    },
    {
      "id": "billableHours",
      "op": "math.max",
      "args": [
        "$p.one",
        "$n.billableHoursRaw"
      ]
    },
    {
      "id": "breakEvenHourlyCents",
      "op": "math.divRound",
      "rounding": "HALF_UP",
      "args": [
        "$n.targetGrossCents",
        "$n.billableHours"
      ]
    }
  ],
  "outputs": [
    {
      "id": "w2SsCents",
      "ref": "$n.w2SsCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "w2MedCents",
      "ref": "$n.w2MedCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "w2BaseFicaCents",
      "ref": "$n.w2BaseFicaCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "w2AddlMedCents",
      "ref": "$n.w2AddlMedCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "w2TotalFicaCents",
      "ref": "$n.w2TotalFicaCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "w2QbiCents",
      "ref": "$n.w2QbiCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "seBaseCents",
      "ref": "$n.seBaseCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "c1099SsCents",
      "ref": "$n.c1099SsCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "c1099MedCents",
      "ref": "$n.c1099MedCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "c1099SeTaxCents",
      "ref": "$n.c1099SeTaxCents",
      "type": "money",
      "primary": true
    },
    {
      "id": "c1099AddlMedCents",
      "ref": "$n.c1099AddlMedCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "c1099TotalSeTaxCents",
      "ref": "$n.c1099TotalSeTaxCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "halfSeDedCents",
      "ref": "$n.halfSeDedCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "qbiEligibleCents",
      "ref": "$n.qbiEligibleCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "qbiThresholdCents",
      "ref": "$n.qbiThresholdCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "isBelowQbiThreshold",
      "ref": "$n.isBelowQbiThreshold",
      "type": "boolean",
      "primary": false
    },
    {
      "id": "qbiDedCents",
      "ref": "$n.qbiDedCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "total1099TaxDedCents",
      "ref": "$n.total1099TaxDedCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "extraSeTaxCents",
      "ref": "$n.extraSeTaxCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "isSsCapped",
      "ref": "$n.isSsCapped",
      "type": "boolean",
      "primary": false
    },
    {
      "id": "isSeSsCapped",
      "ref": "$n.isSeSsCapped",
      "type": "boolean",
      "primary": false
    },
    {
      "id": "healthAnnualCents",
      "ref": "$n.healthAnnualCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "matchAnnualCents",
      "ref": "$n.matchAnnualCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "targetGrossCents",
      "ref": "$n.targetGrossCents",
      "type": "money",
      "primary": false
    },
    {
      "id": "billableHours",
      "ref": "$n.billableHours",
      "type": "integer",
      "primary": false
    },
    {
      "id": "breakEvenHourlyCents",
      "ref": "$n.breakEvenHourlyCents",
      "type": "money",
      "primary": false
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "advanced"
      },
      {
        "type": "kpi"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ]
  },
  "oracles": {
    "file": "tools/oracles/index.json"
  },
  "acceptance": {
    "desktopMaxWidth": 1280,
    "mobileMinWidth": 360,
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ]
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
