# chess-clock 專案規則

此為獨立的 GitHub Pages Web App（實體雙人棋鐘）。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 `../webapp-kit` 備援快照或本專案 `README.md` 與 `docs/`。用繁體中文（台灣）溝通。

- 每次施工先從共用庫執行 `node tools/audit.mjs changes chess-clock`（若已登記），核對收件匣與適用規範，再依順序讀本專案 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先讀完第一、二層且絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 與 Git 工作區。
- 嚴格遵守 `../webapp-kit/docs/TASTE.md`：低彩度極簡實體機械工具感、等寬數字絕不抖動、無廉價 emoji 與卡通感、主頁 80/20 克制、零外部執行期 CDN、零上傳隱私。
- **分享按鈕位置（R053）**：本工具屬純個人即時桌面工具，分享時間設定連結按鈕收在「？」說明頁頂端，保持主棋鐘介面極簡。
- **R020 無聲音訊禁令**：只在使用者按壓、讀秒倒數或超時當下合成一次性 Web Audio 聲響，嚴禁使用任何無聲／常駐音訊防止休眠；防休眠僅使用 `navigator.wakeLock`。
- 交付內容修改後，先執行 `node tools/prepare-preview.mjs` 準備版號與 `offline.html`，跑 `node --test tools/verify.mjs`、`node ../webapp-kit/tools/stability-lint.mjs chess-clock` 與 `node ../webapp-kit/tools/stability-smoke.mjs chess-clock`。
- 版號 `version.js` 嚴格保持 `const RELEASE = 'v001';` 格式（三位數補零）；Beta 標記僅於頁首 UI 顯示為 `v001 · Beta`，純文字 `by TaiOne` 不可點擊。
- 公開目錄 `webApps` 同步優先使用投遞箱模式：`node ../webapp-kit/tools/publish-app.mjs chess-clock --publish --queue` 或 `node ../webapp-kit/tools/directory-queue.mjs enqueue chess-clock`。
