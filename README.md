# Threads AI Writer

以繁體中文建立研究任務，整理成可直接交給 ChatGPT 的 Threads 寫作指令。

## 免費版功能

- GitHub Pages 免費網站
- 設定文章主題、風格、形式與補充方向
- 貼上研究資料、新聞內容或來源網址
- 產生完整研究與寫作提示詞
- 一鍵複製到 ChatGPT
- 只產生草稿，不會自動發布 Threads

## 網站

https://kananekomiro.github.io/threads-ai-writer/

## 如何使用

1. 開啟網站並輸入文章主題。
2. 選擇內容風格與文章形式。
3. 可貼上新聞、公告、財報摘要或網址；也可以留白，請 ChatGPT 使用可用的網路搜尋功能。
4. 按「產生 ChatGPT 指令」。
5. 按「複製指令」，貼到 ChatGPT，檢查研究來源與數字後再使用。

## 費用與隱私

- 本網站前端使用 GitHub Pages，不需要 OpenAI API Key。
- 網站不會呼叫付費 AI API，也不會將輸入內容傳送到自建後端。
- ChatGPT 的可用功能依你的帳戶方案與使用限制而定。
- 若未來加入自動搜尋或自動生成 API，可能產生額外費用；目前免費版不需要部署 Cloudflare Worker。

## 專案結構

- `index.html` / `style.css` / `app.js`：GitHub Pages 前端
- `worker/index.js`：未啟用的未來 API 後端範本
- `wrangler.toml`：未啟用的 Worker 部署範本

## Roadmap

- [x] 免費寫作工作台
- [x] 研究資料輸入欄位
- [x] ChatGPT 指令產生與複製
- [ ] 草稿本機儲存
- [ ] 逐則串文編輯與字數提示
- [ ] 未來再評估自動化研究與發布
