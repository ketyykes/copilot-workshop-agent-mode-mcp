# 專案規則：待辦清單 App

這份檔案會自動帶入每一次與 Copilot 的對話。請在這個專案中一律遵守以下規則。

## 技術限制

- 這是純前端專案，只用 HTML、CSS、原生 JavaScript。
- 禁止引入任何框架或套件（例如 React、Vue、jQuery、Bootstrap、Tailwind）；不要建立 `package.json`，不要執行 `npm install`。
- 不要引用外部 CDN，所有資源都必須在本機，App 要能離線運作。
- 檔案結構固定為根目錄的 `index.html`、`styles.css`、`app.js`，不要新增其他程式檔案，也不要把 CSS／JavaScript 內嵌進 HTML。

## 程式風格

- 註解一律使用繁體中文（台灣用語）；變數與函式命名使用英文 camelCase。
- CSS 顏色一律使用 `:root` 定義的 CSS 變數，不要在選擇器裡寫死色碼；深色主題只能透過覆寫變數來調整。
- 使用 `const`／`let`，不要使用 `var`。
- 產生 DOM 內容時使用 `textContent` 或 `document.createElement`，不要用 `innerHTML` 組字串，避免 XSS。
- 讀寫 `localStorage` 時要處理資料不存在、格式錯誤或無法存取的情況，並安全地回退成預設值。

## 協作方式

- 動手修改之前，先條列說明打算改哪些檔案、做什麼變動，等我確認後才開始。
- 一次只處理一件事，不要順手做我沒有要求的重構或功能。
- 改完之後，說明要怎麼在瀏覽器中驗證這次的變更。
