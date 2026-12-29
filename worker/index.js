const ALLOWED_ORIGIN = "https://kananekomiro.github.io";
const DAILY_LIMIT = 8;

function json(data, status = 200, origin = ALLOWED_ORIGIN) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    }
  });
}

async function hash(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function getText(response) {
  const parts = [];
  for (const item of response.output || []) {
    if (item.type !== "message") continue;
    for (const content of item.content || []) {
      if (content.type === "output_text" && content.text) parts.push(content.text);
    }
  }
  return parts.join("\n\n").trim();
}

function getSources(response) {
  const found = new Map();
  for (const item of response.output || []) {
    if (item.type === "web_search_call") {
      for (const source of item.action?.sources || []) {
        if (source.url) found.set(source.url, { title: source.title || source.url, url: source.url });
      }
    }
    if (item.type === "message") {
      for (const content of item.content || []) {
        for (const annotation of content.annotations || []) {
          if (annotation.type === "url_citation" && annotation.url) {
            found.set(annotation.url, { title: annotation.title || annotation.url, url: annotation.url });
          }
        }
      }
    }
  }
  return [...found.values()].slice(0, 12);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (origin !== ALLOWED_ORIGIN) return json({ error: "Origin not allowed." }, 403);
    if (request.method === "OPTIONS") return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Vary": "Origin"
      }
    });
    if (request.method !== "POST" || new URL(request.url).pathname !== "/api/generate") {
      return json({ error: "Not found." }, 404);
    }
    if (!env.OPENAI_API_KEY) return json({ error: "後端尚未設定 OpenAI API 金鑰。" }, 503);
    if (!env.USAGE_KV) return json({ error: "後端尚未設定使用量限制資料庫（KV）。" }, 503);

    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const day = new Date().toISOString().slice(0, 10);
    const key = "usage:" + day + ":" + (await hash(ip));
    const count = Number(await env.USAGE_KV.get(key) || "0");
    if (count >= DAILY_LIMIT) return json({ error: "今日試用次數已達上限，請明天再試。" }, 429);

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "請求格式錯誤。" }, 400);
    }
    const topic = typeof body.topic === "string" ? body.topic.trim().slice(0, 500) : "";
    const style = typeof body.style === "string" ? body.style.slice(0, 50) : "客觀新聞整理";
    const format = body.format === "single" ? "單篇貼文" : "多則串文";
    const direction = typeof body.direction === "string" ? body.direction.trim().slice(0, 1000) : "";
    if (!topic) return json({ error: "請輸入文章主題。" }, 400);

    const instructions = [
      "你是嚴謹的繁體中文 Threads 研究編輯。",
      "先使用網路搜尋研究主題，再撰寫文章。優先一手來源：公司公告、財報、政府或監管機構、交易所、研究論文；必要時使用可信新聞媒體。",
      "所有重要數字、日期、股價、財務數據都必須有來源支持，並清楚寫明期間、幣別、單位與比較基準。不可把預測寫成事實，不可捏造來源或數據。",
      "若不同來源數據不一致，指出差異與可能原因；若找不到可靠資料，明確說明資料限制。",
      "採用指定風格，使用自然、清楚、不浮誇的繁體中文。避免空泛開場、重複結論與過度使用 emoji。",
      "輸出可直接編輯的完整草稿。多則串文請以「1/6」「2/6」等標示，每則聚焦一個重點，最後一則收束並附來源。單篇貼文請寫成一篇完整短文。",
      "文末另列「資料核對提醒」，說明哪些數字或資訊仍需人工確認。只產生草稿，絕不可聲稱已發布。"
    ].join("\\n");
    const input = [
      "主題：" + topic,
      "風格：" + style,
      "形式：" + format,
      "補充方向：" + (direction || "請自行判斷最重要的產業與時事脈絡。"),
      "請研究截至目前可取得的最新公開資訊，並在文章中標註引用來源。"
    ].join("\\n");

    let apiResponse;
    try {
      apiResponse = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + env.OPENAI_API_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: env.OPENAI_MODEL || "gpt-6.3-astra",
          instructions,
          input,
          tools: [{ type: "web_search", search_context_size: "high" }],
          tool_choice: "auto",
          max_tool_calls: 5,
          include: ["web_search_call.action.sources"]
        })
      });
    } catch {
      return json({ error: "無法連線至 AI 服務，請稍後再試。" }, 502);
    }
    if (!apiResponse.ok) {
      const detail = await apiResponse.text();
      return json({ error: "AI 服務回應錯誤：" + detail.slice(0, 300) }, 502);
    }
    const data = await apiResponse.json();
    const text = getText(data);
    if (!text) return json({ error: "AI 沒有回傳文章內容，請稍後重試。" }, 502);

    await env.USAGE_KV.put(key, String(count + 1), { expirationTtl: 86400 });
    return json({ text, sources: getSources(data), remaining: DAILY_LIMIT - count - 1 });
  }
};
