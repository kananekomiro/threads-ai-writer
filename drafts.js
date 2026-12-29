const $ = (id) => document.getElementById(id);

try { $("url").value = localStorage.getItem("workerUrl") || ""; } catch {}

async function api(path, body) {
  const base = $("url").value.trim().replace(/\/+$/, "");
  if (!base.startsWith("https://")) throw new Error("請填入 https:// 開頭的 Worker 網址。");
  try { localStorage.setItem("workerUrl", base); } catch {}
  const res = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: { "Authorization": "Bearer " + $("password").value, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "發生錯誤");
  return data;
}

// 草稿內容來自 AI 與網路搜尋，一律用 textContent，不用 innerHTML
function card(draft) {
  const el = document.createElement("article");
  const meta = document.createElement("small");
  meta.textContent = new Date(draft.createdAt).toLocaleString("zh-TW") + "｜約 NT$" + draft.costTwd + (draft.truncated ? "｜內容被截斷" : "");
  const title = document.createElement("h3");
  title.textContent = draft.topic;
  const text = document.createElement("pre");
  text.textContent = draft.text;
  text.contentEditable = "true";
  const copy = document.createElement("button");
  copy.textContent = "複製";
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(text.innerText); copy.textContent = "已複製"; }
    catch { copy.textContent = "請手動複製"; }
  };
  el.append(meta, title, text, copy);
  return el;
}

async function load() {
  const data = await api("/api/drafts");
  $("topics").value = data.topics.join("\n");
  $("list").replaceChildren(...data.drafts.map(card));
  return data.drafts.length;
}

function run(button, message, task) {
  $(button).onclick = async () => {
    $(button).disabled = true;
    $("status").textContent = message;
    try { $("status").textContent = await task(); }
    catch (error) { $("status").textContent = error.message; }
    $(button).disabled = false;
  };
}

run("load", "載入中…", async () => "共 " + (await load()) + " 篇草稿。");
run("saveTopics", "儲存中…", async () => {
  const data = await api("/api/topics", { topics: $("topics").value.split("\n") });
  return "已儲存 " + data.topics.length + " 個主題。";
});
run("generate", "研究與寫作中，可能要一兩分鐘…", async () => {
  const draft = await api("/api/generate", { topic: $("topic").value });
  $("list").prepend(card(draft));
  return "完成，約 NT$" + draft.costTwd + "。";
});
