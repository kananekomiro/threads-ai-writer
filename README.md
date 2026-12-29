# Threads AI Writer

以繁體中文研究公開資訊並撰寫 Threads 草稿的工具。

## 目前功能

- GitHub Pages 前端寫作工作區
- 主題、風格、文章形式與補充方向設定
- Cloudflare Worker 後端範本
- OpenAI Responses API 網路搜尋與文章生成
- 回傳研究來源連結
- 每個 IP 每日最多 8 次生成（Cloudflare KV）
- 只產生草稿，不會自動發布到 Threads

## 網站

https://kananekomiro.github.io/threads-ai-writer/

## 啟用 AI 後端（一次性設定）

前端網站與 AI 金鑰必須分開。**不要把 OpenAI API Key 放進 GitHub、HTML、JavaScript 或任何公開檔案。**

### 1. 建立 Cloudflare Worker

1. 登入 Cloudflare Dashboard。
2. 進入 **Workers & Pages**，建立一個 Worker。
3. 將本專案的 `worker/index.js` 貼入 Worker 編輯器，部署。
4. 在 Worker 的 **Settings → Variables and Secrets** 新增 Secret：
   - 名稱：`OPENAI_API_KEY`
   - 值：你的 OpenAI API Key
5. 可新增一般變數 `OPENAI_MODEL`，值為 `gpt-6.3-astra`（若帳戶無此模型權限，需改成帳戶可用的模型）。

### 2. 設定每日使用量限制

1. 在 Cloudflare **Storage & Databases → KV** 建立一個 KV namespace，例如 `threads-writer-usage`。
2. 到 Worker 的 **Settings → Bindings**，新增 KV Namespace binding：
   - Variable name：`USAGE_KV`
   - KV namespace：選擇剛建立的 namespace
3. 重新部署 Worker。

預設每個 IP 每日最多 8 次 AI 生成。這是基本防濫用措施，不等於完整帳號驗證；正式公開營運前，建議再加 Cloudflare Turnstile 與更嚴格的流量控管。

### 3. 連接 GitHub Pages 前端

1. 部署 Worker 後，複製 Worker 網址，例如 `https://threads-ai-writer-api.<你的帳號>.workers.dev`。
2. 到 GitHub repository 的 `app.js`，將最上方的：
   `const API_URL = "";`
   改成：
   `const API_URL = "https://你的-worker-網址";`
3. Commit 變更，等待 GitHub Pages 更新。
4. 打開網站，輸入主題，測試「AI 研究並生成文章」。

## 費用與安全

- ChatGPT 訂閱與 OpenAI API 用量是分開計費的。使用 API 前請先在 OpenAI Platform 設定付款方式與用量上限。
- API Key 只存放在 Cloudflare Worker Secret，不會出現在前端。
- 網路搜尋與模型生成都可能產生 API 費用。
- 請先用小量測試，並在 OpenAI Platform 設定預算或用量通知。
- CORS 只限制瀏覽器來源，不能單獨防止機器人濫用；目前另以 Cloudflare KV 做 IP 每日次數限制。

## 專案結構

- `index.html` / `style.css` / `app.js`：GitHub Pages 前端
- `worker/index.js`：Cloudflare Worker API
- `wrangler.toml`：Worker 部署設定範本

## Roadmap

- [x] 前端寫作工作區
- [x] AI 研究與生成後端範本
- [x] 來源連結回傳
- [x] 基本每日用量限制
- [ ] 完成 Cloudflare Worker 部署與前端串接
- [ ] 加入逐則編輯、重新生成與草稿儲存
- [ ] 未來再評估人工確認後的 Threads 發布
