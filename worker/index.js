const ALLOWED_ORIGIN = "https://kananekomiro.github.io";
const DAILY_LIMIT = 5;          // 全站每天最多生成篇數（含排程），控制費用
const USD_TWD = 32;             // 估算用匯率
const PRICE = { input: 2 / 1e6, output: 10 / 1e6, search: 10 / 1000 }; // Claude Sonnet 5.6（美元）

const CORS = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Vary": "Origin"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS }
  });
}

const SYSTEM = [
  "你是繁體中文 Threads 研究編輯。先用網路搜尋研究主題，再寫草稿。",
  "優先使用公司公告、財報、政府與交易所資料。數字、日期、股價要寫清楚期間、幣別與比較基準，查不到就說查不到，不可捏造。股價要註明是哪一天的收盤價。",
  "口語但專業，先講重點，句子長短交錯。不用刻意修辭和隱喻，不用「首先、其次、總結、值得注意的是」這類過渡詞，少用條列。",
  "寫成多則串文，標示 1/N。每則含來源連結不超過 500 字元，每則最後附上該則使用的來源連結。不推薦買賣。",
  "最後用「【發布前核對】」列出需要人工確認的項目。只輸出草稿與核對項目，不要描述你的搜尋過程。"
].join("\n");

async function callClaude(env, topic) {
  const messages = [{
    role: "user",
    content: "今天是 " + taipeiDate() + "。主題：" + topic
  }];
  const usage = { input: 0, output: 0, search: 0 };

  for (let round = 0; round < 3; round++) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": env.ANTHROPIC_API_KEY,
        "anthropic-version": "2026-10-21",
        "content-type": "application/json"
      },
      body: JSON.stringify({
        model: env.CLAUDE_MODEL || "claude-sonnet-5-6",
        max_tokens: 8000,
        system: SYSTEM,
        messages,
        tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 3, response_inclusion: "excluded" }]
      })
    });
    if (!res.ok) throw new Error("Claude API " + res.status + "：" + (await res.text()).slice(0, 300));
    const data = await res.json();
    usage.input += data.usage.input_tokens + (data.usage.cache_creation_input_tokens || 0) + (data.usage.cache_read_input_tokens || 0);
    usage.output += data.usage.output_tokens;
    usage.search += data.usage.server_tool_use?.web_search_requests || 0;

    if (data.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: data.content });
      continue;
    }
    // 只取最後一次工具結果之後的文字（略過搜尋前的說明）
    const lastTool = data.content.map((b) => b.type.endsWith("_tool_result")).lastIndexOf(true);
    const text = data.content.slice(lastTool + 1).filter((b) => b.type === "text").map((b) => b.text).join("").trim();
    if (!text) throw new Error("Claude 沒有回傳文章內容。");
    const costUsd = usage.input * PRICE.input + usage.output * PRICE.output + usage.search * PRICE.search;
    return { text, truncated: data.stop_reason === "max_tokens", costTwd: Number((costUsd * USD_TWD).toFixed(2)) };
  }
  throw new Error("研究時間過長，請縮小主題後重試。");
}

function taipeiDate() {
  return new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
}

async function createDraft(env, topic) {
  const key = "count:" + taipeiDate();
  const count = Number(await env.DRAFTS_KV.get(key) || "0");
  if (count >= DAILY_LIMIT) throw new Error("今天已達生成上限。");
  // 先計數，失敗的呼叫也可能被收費
  await env.DRAFTS_KV.put(key, String(count + 1), { expirationTtl: 172800 });

  const draft = { topic, createdAt: new Date().toISOString(), ...(await callClaude(env, topic)) };
  await env.DRAFTS_KV.put("draft:" + draft.createdAt, JSON.stringify(draft), { expirationTtl: 60 * 86400 });
  return draft;
}

async function getTopics(env) {
  return JSON.parse(await env.DRAFTS_KV.get("topics") || "[]");
}

export default {
  async fetch(request, env) {
    if (request.headers.get("Origin") !== ALLOWED_ORIGIN) return json({ error: "Origin not allowed." }, 403);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (!env.ANTHROPIC_API_KEY || !env.APP_PASSWORD || !env.DRAFTS_KV) {
      return json({ error: "後端尚未設定完成（API 金鑰、密碼或 KV）。" }, 503);
    }
    if (request.headers.get("Authorization") !== "Bearer " + env.APP_PASSWORD) {
      return json({ error: "密碼錯誤。" }, 401);
    }

    const route = request.method + " " + new URL(request.url).pathname;
    try {
      if (route === "GET /api/drafts") {
        const list = await env.DRAFTS_KV.list({ prefix: "draft:" });
        const keys = list.keys.map((k) => k.name).sort().reverse().slice(0, 20);
        const drafts = await Promise.all(keys.map(async (k) => JSON.parse(await env.DRAFTS_KV.get(k))));
        return json({ drafts: drafts.filter(Boolean), topics: await getTopics(env) });
      }
      const body = await request.json().catch(() => ({}));
      if (route === "POST /api/topics") {
        const topics = (Array.isArray(body.topics) ? body.topics : [])
          .filter((t) => typeof t === "string" && t.trim()).map((t) => t.trim().slice(0, 500)).slice(0, 60);
        await env.DRAFTS_KV.put("topics", JSON.stringify(topics));
        return json({ topics });
      }
      if (route === "POST /api/generate") {
        const topic = typeof body.topic === "string" ? body.topic.trim().slice(0, 500) : "";
        if (!topic) return json({ error: "請輸入文章主題。" }, 400);
        return json(await createDraft(env, topic));
      }
      return json({ error: "Not found." }, 404);
    } catch (error) {
      return json({ error: error.message }, 502);
    }
  },

  // 每天排程：依序取主題清單的下一個
  async scheduled(event, env) {
    const topics = await getTopics(env);
    if (!topics.length) return;
    const day = Math.floor(event.scheduledTime / 86400e3);
    await createDraft(env, topics[day % topics.length]);
  }
};
