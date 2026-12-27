# us-w2-vs-1099 專案交接

## 目標與使用情境

- **產品名稱**：W-2 vs 1099 True Rate Calc（`us-w2-vs-1099`）
- **版本狀態**：`v001 · Beta`（未打磨轉正前維持 `Beta` 標記，待日後通過 `PERSONA-QA.md` 五角色驗貨與補齊 18 語介面後再移除）
- **地區分層**：**(A) 硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 代碼 `US`（公開清單標記 `data-region="US"`）。
- **語系範圍**：Beta 期介面僅提供美式英文（`en` / `en-US`）；`tools/directory-names.json` 已填齊全部 18 語系簡短名稱並標註美國（`US`）。
- **核心功能**：輸入 W-2 年薪、自費健保月費、401(k) 雇主提撥比、帶薪休假與國定假日天數（PTO）、非計費行政工時比（並在 `?` 支援 2026 `$184,500` / 2025 `$176,100` IRS/SSA 工資上限切換、年度營運開銷與 S-Corp 合規費調整），即時算得 1099 最低損益兩平時薪、年總營收目標、實際可計費工時、成本組成條圖與 S-Corp（Form 2553）門檻提示。
- **免責聲明**：主結果底部與 `?` 說明均明示「僅供本機試算參考，非正式法律／稅務／會計師意見」，且 100% 本機計算、零資料上傳。

## 施工前查核與適用條件

- **查核日期**：2026-12-26（依 `webapp-kit` `AGENTS.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md`、`TASTE.md`）。
- **裝置與分享歸類**：一般全裝置工具（行動優先＋桌機雙欄）。屬「帶參數／試算結果型工具」（R053），於主結果卡配置 **Copy summary**（唯一主強調色按鈕）、**Share** 與 **Reset**（附 Top-Layer `popover="manual"` 4.5 秒 Undo 條，R098/R099）。
- **專案例外**：依 (A) 類 Beta 授權，介面暫採 `en-US` 單語，故頂列不放語系下拉選單；待轉正前補齊 18 語系 UI 與 `PERSONA-QA.md` 驗貨。

## 檔案分工、資料保存、版本與快取機制

- `index.html`、`style.css`、`app.js`：核心介面、無印低彩度 RWD 排版與純計算引擎（`calculateBreakdown` 可於 Node 單元測試重用）。
- `locales.js`、`site.js`、`download.js`、`versions.js`、`sw.js`、`version.js`、`manifest.webmanifest`：延用 `webapp-kit` 雙軌離線架構（瀏覽器自動查版、獨立安裝版於 `?` 手動更新、`offline.html` 固定版本離線單檔）。
- **資料保存**：透過 `localStorage`（鍵 `us-w2-vs-1099.state.v1`，帶 `schemaVersion: 1` 與 `try/catch` 防護）與 URL `#hash` 參數保存／分享輸入數值；僅使用 `getItem`／`setItem`／`removeItem` 以完全相容 `history.mjs` 封存隔離。

## 本機預覽、測試、建置及發布指令

```powershell
Set-Location C:\projects\webApp\us-w2-vs-1099
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

共用庫檢查：

```powershell
Set-Location C:\projects\webApp\webapp-kit
node tools/stability-lint.mjs us-w2-vs-1099 --strict
node tools/stability-smoke.mjs us-w2-vs-1099
```

## 已測項目與結果

- `node tools/prepare-preview.mjs`：PASS（產出 `Preview v001` 與 `offline.html`）
- `node --test tools/verify.mjs`：PASS（17/17 全數通過，涵蓋 FICA 上限、可計費工時、S-Corp 門檻、URL hash 往返、單檔離線一致性、SW 雙快取、GoatCounter 隱私隔離、18 語 `directory-names.json` 與無孤兒控件）
- `node ..\webapp-kit\tools\stability-lint.mjs us-w2-vs-1099 --strict`：PASS（0 error(s), 0 warn(s)）
- `node ..\webapp-kit\tools\stability-smoke.mjs us-w2-vs-1099`：PASS（5/5 gates：clean-load、corrupt-storage、3 viewports overflow、offline-mode、rapid-clicks）
- Edge Headless CDP 深度實機模擬（`1280×800`、`390×844`、`file://offline.html`）：PASS（0 `console.error`/`pageerror`、全可見控件 Hit-Test 通過、手機按鈕皆 ≥ `44px`、首屏完整容納主結果與五大輸入、Reset + Undo 與 `localStorage` 重載還原通過、離線單檔 `#hash` 帶入與互動正常）
- **實機待測項目**：iPhone / iPad Safari 與 Android Chrome 實機加入主畫面安裝與 Pages 線上首次載入驗收（待建倉上線後執行）。

## GitHub 儲存庫、Pages、公開清單與速率限制接續

- **Local 測試清單**：已透過 `node tools/catalog.mjs --add us-w2-vs-1099 "W-2 vs 1099 Rate Calc (US)"` 登記至 `webapp-kit/catalog.local`（`catalog.mjs --refresh` 因本機 `4417` 清單服務未啟動回傳 `fetch failed`，啟動後重整即可）。
- **GitHub 狀態**：目前本機已完成乾淨 `main` 提交；因 `webapp-kit` 共用 `gh-throttle.mjs` 記錄 `createRepository` 處於冷卻中（`cooldownUntil: 2026-12-26T05:41:21.142Z`，約剩 21 分鐘，原因 `GitHub createRepository secondary rate limit`，登記方 `jp-noshi-guide-dev`），依規範保留本機 commit、未強行重試建倉。

### 冷卻解除後一鍵建倉、啟用 Pages 並投遞公開清單指令

```powershell
# 1. 確認冷卻已結束並取得 createRepository 節流權
Set-Location C:\projects\webApp\webapp-kit
node tools/gh-throttle.mjs status
node tools/gh-throttle.mjs acquire --owner us-w2-vs-1099-dev --wait 90

# 2. 建立公開倉 peterkuo/us-w2-vs-1099、推送 main 並啟用 main/root GitHub Pages
Set-Location C:\projects\webApp\us-w2-vs-1099
gh repo create peterkuo/us-w2-vs-1099 --public --description "US W-2 salary to 1099 freelance hourly rate converter (FICA, health, PTO, 401k, admin, S-Corp hint). 100% local & offline." --homepage "https://peterkuo.github.io/us-w2-vs-1099/" --source . --remote origin --push
gh api -X POST repos/peterkuo/us-w2-vs-1099/pages -f source[branch]=main -f source[path]=/

# 3. 驗證部署並投遞至 webApps 公開清單佇列（留意須標註 data-region="US" 與 Beta 標籤）
Set-Location C:\projects\webApp\webapp-kit
node tools/publish-app.mjs us-w2-vs-1099 --publish --queue
```

> 備註：因 `us-w2-vs-1099` 為首次收錄於 `webApps` 的 `(A)` 類 `US` 地區且標記 `Beta` 的新 App，若 `webApps` 公關批次 `directory-queue.mjs flush` 遇到 `new-or-renamed` 需人工／公關窗口首錄，請依佇列回條於 `webApps` 首錄並加上 `data-region="US"` 與低調 `Beta` 標籤。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T09:29:28.632Z
- **GitHub 儲存庫**：https://github.com/peterkuo/us-w2-vs-1099（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/us-w2-vs-1099/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs us-w2-vs-1099 --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
