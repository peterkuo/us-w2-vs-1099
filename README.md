# W-2 vs 1099 True Rate Calc (`us-w2-vs-1099`)

A static, offline-capable US W-2 salary to 1099 freelance hourly rate converter (`v001 · Beta`, **United States / `US` region**).

- **Live site**: `https://peterkuo.github.io/us-w2-vs-1099/`
- **Public directory**: [Web Apps by TaiOne](https://peterkuo.github.io/webApps/)

## What it calculates

- **Employer 7.65% FICA**: 6.2% Social Security up to the IRS/SSA annual wage base (`$184,500` for 2026; `$176,100` for 2025 selectable in **?**) plus 1.45% Medicare on all W-2 wages.
- **Self-paid health insurance**: Annualized replacement cost (`$/mo × 12`).
- **401(k) match replacement**: Lost employer match (`% × W-2 salary`).
- **PTO & non-billable admin hours**: Adjusts from `2,080` nominal hours (`52 × 40`) by subtracting paid time off/holidays (`days × 8`) and non-billable admin/bench time (`%`) to find true billable hours.
- **S-Corp election threshold hint (Form 2553)**: Compares Schedule C self-employment tax (`15.3%` on `92.35%` of net profit up to the SS cap, `2.9%` above) against an illustrative S-Corp W-2 salary split (`60%` of net profit, `$45,000` floor) minus estimated annual payroll and 1120-S compliance costs (`$3,000` default).

> **Disclaimer**: For local estimation and educational comparison only — not formal legal, tax, or CPA advice. 100% of calculations run locally in your browser with zero uploads.

## Page views and privacy

On the official GitHub Pages site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/us-w2-vs-1099/` with a random cache buster, excluding URL parameters, hash settings, and user inputs. Local previews, offline launches, and downloaded HTML files never send analytics requests.

## Updates and offline use

- Browser tabs check for updates when opened online.
- Installed home-screen apps update only via **? → Check for updates and install**.
- Press `Ctrl+S` / `⌘S` or open **? → Download offline HTML** to save a standalone single-file `offline.html` copy.

## Development

Requires Node.js 22.15+ (or 24+) and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Also run shared workspace checks from `../webapp-kit`:

```sh
node tools/stability-lint.mjs us-w2-vs-1099
node tools/stability-smoke.mjs us-w2-vs-1099
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
