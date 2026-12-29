# Threads AI Writer

用 Claude 研究主題、撰寫繁體中文 Threads 串文。網站：https://kananekomiro.github.io/threads-ai-writer/

## 兩種用法

- **寫作工作台**（`index.html`，免費）：產生指令，貼到 Claude 使用。
- **每日草稿**（`drafts.html`，API 付費）：Cloudflare Worker 呼叫 Claude API，每天台北 07:00 依主題清單產一篇草稿。只產草稿，不會自動發布。

## 部署每日草稿

需要 Cloudflare 帳號、Node.js，以及在 Claude Console 儲值後取得的 API 金鑰（與 Claude 訂閱分開計費）。

```bash
git clone https://github.com/kananekomiro/threads-ai-writer
cd threads-ai-writer
npx wrangler login
npx wrangler kv namespace create DRAFTS_KV   # 把回傳的 id 填進 wrangler.toml
npx wrangler deploy
npx wrangler secret put ANTHROPIC_API_KEY
npx wrangler secret put APP_PASSWORD         # 自訂一組長密碼
```

接著打開 `drafts.html`，填入 Worker 網址和密碼，儲存主題清單。

## 費用

模型為 Claude Sonnet 5.6（每百萬 token 輸入 US$2、輸出 US$10），網路搜尋每千次 US$10。每篇最多搜尋 3 次，全站每天最多 5 篇。草稿頁會顯示每篇的估算費用（匯率以 32 計），請以 Claude Console 帳單為準，並在 Console 設定花費上限。

## Roadmap

- [x] 寫作工作台
- [x] 每日自動產草稿
- [ ] 透過 Threads API 按鈕發布
- [ ] 追蹤觀看、讚、轉發
