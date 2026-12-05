![工作坊完成徽章](https://img.shields.io/badge/GitHub_Copilot_實戰工作坊-已完成-1F883D?style=for-the-badge&logo=githubcopilot&logoColor=white)

# 待辦清單 Web App

在「GitHub Copilot 實戰工作坊：Agent Mode × MCP × Agentic Workflows」中完成的待辦清單網頁應用程式。整個專案從空白 repo 開始，由 AI 程式代理依照需求規格撰寫、修改與驗證程式碼，並透過 MCP 與 GitHub issue／Pull Request 流程迭代功能。

## 🌐 線上展示

<https://ketyykes.github.io/copilot-workshop-agent-mode-mcp/>

> 透過 GitHub Pages 從 `main` 分支的根目錄部署，純靜態網頁，不需要伺服器。

## ✨ 功能

- 新增待辦事項；空白內容不會被新增
- 勾選完成後，文字加上刪除線並淡化
- 刪除單筆待辦，以及一次清除所有已完成項目（會先跳出確認對話框）
- 「全部／未完成／已完成」三種篩選，重新整理後會維持上次選擇的篩選條件
- 項目因勾選狀態改變而被篩選隱藏時，提示使用者資料只是被隱藏、沒有被刪除，並提供「顯示全部」按鈕
- 底部顯示「未完成：N 項」，數字不受篩選影響
- 深色／淺色模式切換；沒有手動選擇時跟隨作業系統設定（`prefers-color-scheme`）
- 所有資料（待辦、主題、篩選條件）存在瀏覽器的 `localStorage`，重新整理後仍保留
- 支援手機螢幕（RWD）

## 🛠 技術

- **純 HTML／CSS／原生 JavaScript**：沒有任何框架、套件或建置工具，也沒有 `package.json`
- **離線可用**：不引用外部 CDN，檔案結構固定為 `index.html`、`styles.css`、`app.js`
- **資料保存**：`localStorage`，讀取時會驗證資料格式，遇到不合法的值會安全回退成預設值
- **主題**：顏色全部定義為 `:root` 的 CSS 變數，深色主題只覆寫變數
- **安全性**：畫面內容一律以 `textContent`／`createElement` 產生，不用 `innerHTML` 組字串，避免 XSS
- **型別標註**：以 TypeScript 風格的 JSDoc（`@type`、`@typedef`）標註函式與資料結構

## 🤖 開發方式

這個專案依照工作坊的五個關卡完成。工作坊的設計是使用 VS Code 中的 GitHub Copilot Agent Mode；這次實際執行各關卡的 AI 程式代理是 **Claude Code**，流程與提示詞相同。

1. **Agent Mode**：用一段完整的需求規格，讓 AI 代理從零建立三個檔案，再一次修改多個檔案加上深色模式與篩選功能，每一步都在瀏覽器中實際驗證。
2. **還原練習**：故意下達錯誤指令把專案改壞（內嵌成單一檔案、移除 `localStorage`），再從 git 的 checkpoint 救回來。
3. **MCP**：在 `.vscode/mcp.json` 設定 Microsoft Learn 與 GitHub 兩個 MCP Server；實際透過 MCP 協定查詢 Microsoft Learn 的深色模式與色彩對比文件，並用 GitHub MCP 讀取 repo 的 issue。
4. **Agentic Workflow**：建立 `.github/copilot-instructions.md`（專案規則）與 `.github/prompts/fix-issue.prompt.md`（修 issue 的劇本），依照劇本處理三個 issue：讀 issue → 提出計畫 → 開分支 → 修改 → 驗證 → commit／push → 透過 GitHub MCP 開 PR。
   - [#5](https://github.com/ketyykes/copilot-workshop-agent-mode-mcp/pull/5)：重新整理後保留篩選條件（Closes #2）
   - [#6](https://github.com/ketyykes/copilot-workshop-agent-mode-mcp/pull/6)：項目被篩選隱藏時提示資料沒有被刪除（Closes #3）
   - [#7](https://github.com/ketyykes/copilot-workshop-agent-mode-mcp/pull/7)：新增「清除已完成」按鈕（Closes #4）
5. **結業**：合併 PR、開啟 GitHub Pages、整理這份作品集。

## 💡 我學到什麼

- **需求寫得越完整，AI 代理越能一次到位**：技術限制、檔案結構、驗收條件一次講清楚，比來回修正更省時間，也更省額度。
- **AI 的產出一定要實際驗證**：每次修改後都在瀏覽器實測，例如重新整理後資料是否保留、不合法的 `localStorage` 值是否能安全回退。
- **先 commit 再讓 AI 動手**：有了 checkpoint，就算 AI 把專案改壞，也能用 git 安全地救回來。
- **MCP 讓 AI 能使用外部的最新資訊**：查官方文件、讀 issue、開 PR 都能交給代理，但寫入類操作仍需要人把關。
- **把重複的流程寫成劇本**：`fix-issue.prompt.md` 寫好之後，修第二、第三個 issue 時幾乎不需要再交代細節。

## 📄 授權

本專案以 [MIT License](LICENSE) 授權。
