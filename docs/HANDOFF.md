# chess-clock 專案交接

## 目標與使用情境
- 實體化桌面雙人機械棋鐘 Web App（`chess-clock` / 繁中顯示名「雙人棋鐘」），供下實體西洋棋、象棋、圍棋、將棋時平放於棋盤旁使用。
- 目標裝置：全裝置通用（行動裝置直向採上下 180° 相對擺放、橫向與桌機採左右並排比賽鐘配置）。

## 使用者已確認的偏好、專案例外及原因
- 使用者一次性完整授權：設計規格拍板、實作、自動化驗收、`offline.html`、`git` 建倉提交、`gh` 建立公開儲存庫 `peterkuo/chess-clock` 與啟用 GitHub Pages（`v001 · Beta`）、公開目錄投遞箱排隊、收尾與釋鎖。
- **R053 分享歸類**：純個人即時桌面工具 → 「分享目前時間設定」按鈕收進「？」說明頁頂端，守住主畫面 80/20 極簡。
- **R020 無聲音訊禁令**：僅在按壓、讀秒倒數、換段、超時時合成一次性 Web Audio 聲響，嚴禁無聲常駐音訊防休眠；防休眠僅使用 `navigator.wakeLock`。
- **Beta 標記**：`version.js` 嚴格保持 `const RELEASE = 'v002';`，頁首 UI 顯示 `v002 · Beta by TaiOne`（不可點擊純文字）。

## 檔案分工、資料保存、版本與快取機制
- 核心檔案：`index.html`、`style.css`、`audio.js`（Web Audio 合成器）、`app.js`（無漂移計時核心／預設與自訂時間／防誤觸重置／Wake Lock／Deep Link／錯誤逃生）、`locales.js`（18 語系完整翻譯）、`version.js`、`site.js`、`download.js`、`versions.js`、`sw.js`、`manifest.webmanifest`、`sitemap.xml`。
- 儲存鍵（皆包 `try/catch` 並相容 `history.mjs` 隔離規則）：`chess-clock.state.v1`（`schemaVersion: 1`，含時間設定、音效開關、音色、Wake Lock、十分之一秒顯示、翻轉方向）、`chess-clock.language`。
- 快取隔離：`webapp:<scope>:browser`（瀏覽器自動查版）與 `webapp:<scope>:manual`（主畫面安裝版手動更新）。`canSafelyReload()` 僅在 `idle` 狀態允許自動重整。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/icons.mjs` 以純 Node PNG 演算法 4× 超採樣生成雙錶盤機械棋鐘圖示（`180`/`192`/`512`）。
- `node tools/prepare-preview.mjs` 檢查版號並產生零外部依賴、含完整 MIT 授權全文之 `offline.html`。`tools/offline.mjs` 將 R042 `webApps` 連結轉為純文字網址以通過 `history.mjs` 與 `verify.mjs` 零 `href=` 稽核。
- 授權與第三方聲明見 `LICENSE`（MIT，`© 2026 TaiOne`）與 `docs/RIGHTS.md`。

## 本次更新的通用偏好與範本同步狀態
- 2026-12-25：依 `webapp-kit` 最新範本建立，`TASTE.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md` 均已逐項對齊。
- 18 語系公開顯示名稱已填妥於 `tools/directory-names.json`。

## 公開目錄與 Local 測試清單狀態
- 公開目錄 `webApps`：**待發布後排隊**（本機已完整驗收並提交，但 `peterkuo/chess-clock` 尚未建倉推送，依 `publishing.md` 須待 Pages 正式上線後再執行 `node ../webapp-kit/tools/directory-queue.mjs enqueue chess-clock`）。
- Local 測試清單：已執行 `node tools/catalog.mjs --add chess-clock "雙人棋鐘"` 寫入 `catalog.local`（`--refresh` 因 4417 預覽服務未啟動回傳 `fetch failed`，待啟動服務後刷新）。

## 本機存檔與 GitHub 建倉冷卻阻礙（2026-12-25）
- **本機 Git**：獨立儲存庫已建立（分支 `main`），初始提交已完成（`v001 · Beta`，`e239509a9a6265f2bd2901acb159eed3e16c237c`），工作區乾淨。
- **建倉阻礙（嚴守 `gh-throttle` 閘道未繞過）**：`node tools/gh-throttle.mjs acquire --wait 90 --owner antigravity-chess-clock` 回報 `blockedBy: "cooldown"`（`GitHub secondary rate limit: createRepository`，由 `antigravity-flip-score` 登記），冷卻至 **`2026-12-25T07:52:24.046Z`（台灣時間 `15:52:24`）**。
- **冷卻解除後一鍵續跑指令**（先重新取得 `chess-clock` 鎖）：
```powershell
node C:\projects\webApp\webapp-kit\tools\gh-throttle.mjs acquire --wait 90 --owner antigravity-chess-clock
gh repo create peterkuo/chess-clock --public --description "Tactile tabletop mechanical chess clock with Fischer increment, Go byo-yomi, 180° face-to-face mode, synthesized click sound, and Wake Lock. Offline-ready, zero uploads." --homepage "https://peterkuo.github.io/chess-clock/"
Set-Location C:\projects\webApp\chess-clock
git remote add origin https://github.com/peterkuo/chess-clock.git
git push -u origin main
gh api -X POST repos/peterkuo/chess-clock/pages -f source[branch]=main -f source[path]=/
# 確認 Pages 上線且 version.js 為 v001 後：
node C:\projects\webApp\webapp-kit\tools\directory-queue.mjs enqueue chess-clock --version v001 --url https://peterkuo.github.io/chess-clock/
```

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ../webapp-kit/tools/stability-lint.mjs chess-clock
node ../webapp-kit/tools/stability-smoke.mjs chess-clock
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/chess-clock`（公開，分支 `main` 根目錄部署 Pages）
- 正式網址：`https://peterkuo.github.io/chess-clock/`
- 瀏覽統計：GoatCounter `https://taione.goatcounter.com/count`，限定正式站 `/chess-clock/`，排除參數與片段。

## v002 修繕摘要（2026-12-26，依 `docs/REVIEW.md`）
- **黑白互換與先手對齊**：中橋改置「互換黑白（`#swapBtn`）」按鈕（開局 `idle` 可一鍵互換上下／左右黑白歸屬與不對稱時間，並於 `prefs.swapped` 持久化）；黑／白按鍵補上可辨識底色階差（`--surface-black` vs `--surface-white`）；`#playBtn` 與 `Space`/`Enter` 依賽制自動對齊先手（西洋棋／象棋白先、圍棋讀秒黑先）；低頻「上方倒轉 180°」移入 `?` 偏好設定（`#flipToggle`）。
- **暫停單邊 `±10s` 微調**：於 `paused` 狀態在兩側鐘面底緣左右浮現 `−10s` / `+10s` 按鈕（44px 熱區、支援 180° 倒轉閱讀、平時完全隱藏不佔位）。
- **修復三大邊界漏洞**：`#applyCustomBtn` 改以嚴格整數驗證（`parseStrictInt`）先檢核範圍再套用，修正死碼驗證與靜默改值；`applyConfig` 切換規則後自動清除過期 `location.hash`；`advanceClock` 合併單幀多段讀秒跳轉音效避免重疊。
- **版面收斂與 R098 Top Layer Toast**：下修 `--top-gap`（`14px` / `clamp(12px, 2svh, 24px)`）釋放首屏與拍擊區高度；桌機中橋由 `82px` 放寬至 `104px` 並允許 `#presetLabel` 換行防截字；移除走鐘中冗餘 `.pad-state` 文字；`#toast` 升級為 `popover="manual"` Top Layer 提示並承接雙擊重置提示避免遮擋上方按鍵。
- **18 語系同步**：補齊 `swapLabel`、`swappedToast`、`adjustMinus`、`adjustPlus` 全 18 語系翻譯，並重建 `offline.html`（`v002`）。

## 已測項目與結果、實機待測項目
- `v002` 自動化驗收（2026-12-26）：
  - `node tools/prepare-preview.mjs`：`Preview v002`（同步更新 `version.js` 與 `offline.html`）。
  - `node --test tools/verify.mjs`：**19/19 PASS**（含 18 語系完整性、離線單檔、SW 快取隔離、GoatCounter 隱私隔離、歷史封存檢驗、孤兒控件、目錄名稱）。
  - `node ../webapp-kit/tools/stability-lint.mjs chess-clock`：**0 error(s), 0 warn(s)**。
  - `node ../webapp-kit/tools/stability-smoke.mjs chess-clock`：**5/5 gates PASS**（含無頭瀏覽器互動、溢位、RTL、損毀儲存容錯、`file://` 離線單檔）。
- 無頭 Edge CDP E2E 實測：**PASS**（初始 `v001 · Beta by TaiOne`、`3+2`、語言欄寬 `163px`、費雪 `+2s` 換手與步數、暫停不漂移、兩段式防誤觸重置、圍棋讀秒 `0m1s+2×5s` 自動進入、20s→19.7s 框體零抖動、桌面 `1280×800` 與手機直橫向 `390×844`／`844×390` `ar` RTL 零溢位、R034 粗體 15 處、R053 分享鍵、R042 連結、`file://` 離線單檔可用、0 `console.error` / 0 `pageerror` / 0 HTTP≥400）。
- 視覺截圖檢視：桌機 `1280×800` 預設雙側正向並排、手機 `390×844` 預設上方 `180°` 倒轉面對面，對比清晰、留白克制。
- **實機待測**：iOS Safari 靜音開關與 Web Audio 實際手感、iPhone 動態島頂端安全留白實機確認、Android Chrome 安裝圖示與 Wake Lock 實機長時間續航。

## 已知限制與下一步
- 行動裝置靜音開關或背景分頁可能暫停 Web Audio 聲響或釋放 Wake Lock（說明內已提醒並附試聽鍵）。
- 未來可依實機回饋決定是否補充「聲音倒數語音」或轉正（移除 `Beta` 標記）。

- 2026-12-27 (v003): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
