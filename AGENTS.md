# us-w2-vs-1099 專案規則

此為獨立的 GitHub Pages Web App（**W-2 vs 1099 True Rate Calc**）。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文（台灣）溝通。

## 地區分層與語系例外

- **分類**：**(A) 硬法規／硬格式地區限定 App**
- **地區代碼（ISO 3166-1 alpha-2）**：`US`（公開清單 `webApps` 標記 `data-region="US"`）
- **分類依據**：計算模型綁定美國聯邦 FICA（6.2% 社會安全稅受限於 IRS/SSA 年度工資上限：2026 年 `$184,500`、2025 年 `$176,100`；1.45% Medicare 無上限）、1099 自僱稅（92.35% 淨利乘以 15.3%）、401(k) 雇主提撥對等、美國自費健保與 S-Corp（Form 2553）門檻提示。
- **Beta 期語系例外**：目前為 `v001 · Beta`，介面語系僅提供目標地區美式英文（`en` / `en-US`），不於開發／Beta 期硬翻 18 語介面；待日後拍板轉正式版（移除 `Beta` 標記）前，須通過 `PERSONA-QA.md` 驗貨並依 `languages.md` 補齊全 18 語系 UI。
- **公開清單名稱**：`tools/directory-names.json` 仍維持完整 18 語系簡短名稱並標註適用美國（`US`），供 `webApps` 批次收錄。

## 開發、驗證與發布重點

- 每次施工先依共用開工流程檢查規範更新與 `node tools/audit.mjs changes us-w2-vs-1099`，讀取 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md` 與 `docs/RIGHTS.md`。
- 版號格式：`version.js` 保持 `const RELEASE = 'v001';`，頁首顯示低調的 `v001 · Beta by TaiOne`（純文字可選取、不可點擊）。
- 首次預覽或修改後執行 `node tools/prepare-preview.mjs` 建置 `offline.html`，接著跑 `node --test tools/verify.mjs`、共用庫 `stability-lint.mjs us-w2-vs-1099` 與 `stability-smoke.mjs us-w2-vs-1099`（搭配 `concurrency-gate.mjs`）。
- 公開清單同步採投遞箱模式：`node ..\webapp-kit\tools\publish-app.mjs us-w2-vs-1099 --publish --queue`。
