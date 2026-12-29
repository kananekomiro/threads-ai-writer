// Set this to the deployed Cloudflare Worker URL after backend setup.
const API_URL = "";

const $ = (id) => document.getElementById(id);
const topic = $("topic");
const angle = $("angle");
const style = $("style");
const format = $("format");
const result = $("result");
const emptyState = $("emptyState");
const createBtn = $("createBtn");
const statusText = $("statusText");

function makeBrief() {
  const subject = topic.value.trim();
  const formName = format.value === "thread" ? "多則串文" : "單篇貼文";
  const direction = angle.value.trim() || "由公開且可信的資料出發，整理重要事實、產業脈絡與後續觀察。";
  return [
    "【寫作主題】\\n" + subject,
    "【內容風格】\\n" + style.value,
    "【文章形式】\\n" + formName,
    "【補充方向】\\n" + direction,
    "【研究要求】\\n先搜尋一手資料與可信媒體報導；核對日期、數字、單位及比較基準。清楚區分已確認事實、推論與市場觀點。若資料不足，明確標示，不得自行補造。",
    "【寫作要求】\\n使用自然、易讀的繁體中文。開頭提出讀者值得關注的切入點；每段聚焦一個重點；避免誇張標題、空泛結論與機械式條列。串文需有連貫脈絡，單篇需控制在 Threads 字數限制內。",
    "【交付內容】\\n提供完整貼文、各則字數、資料來源連結，以及需要讀者留意的資料限制。",
    "【發布設定】\\n只產生草稿，不得自動發布。"
  ].join("\\n\\n");
}

function showResult(text, sources = []) {
  const formName = format.value === "thread" ? "多則串文" : "單篇貼文";
  $("resultStyle").textContent = style.value;
  $("resultFormat").textContent = formName;
  $("briefText").textContent = text;
  const box = $("sourcesBox");
  box.replaceChildren();
  if (sources.length) {
    const heading = document.createElement("strong");
    heading.textContent = "研究來源";
    box.appendChild(heading);
    sources.forEach((source) => {
      const link = document.createElement("a");
      link.href = source.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = source.title || source.url;
      box.appendChild(link);
    });
    box.classList.remove("hidden");
  } else {
    box.classList.add("hidden");
  }
  emptyState.classList.add("hidden");
  result.classList.remove("hidden");
  document.querySelector(".draft-badge").textContent = sources.length ? `已研究・${sources.length} 個來源` : "寫作需求已建立";
  $("resultTitle").textContent = sources.length ? "AI 研究與文章草稿" : "你的寫作 Brief";
}

function validateTopic() {
  if (topic.value.trim()) return true;
  topic.focus();
  topic.setCustomValidity("請先輸入文章主題");
  topic.reportValidity();
  topic.addEventListener("input", () => topic.setCustomValidity(""), { once: true });
  return false;
}

$("briefBtn").addEventListener("click", () => {
  if (!validateTopic()) return;
  showResult(makeBrief());
});

createBtn.addEventListener("click", async () => {
  if (!validateTopic()) return;
  if (!API_URL) {
    statusText.textContent = "AI 後端尚未設定。你仍可使用「只建立寫作需求」；接下來請完成 Cloudflare Worker 設定。";
    statusText.style.color = "#b45309";
    showResult(makeBrief());
    return;
  }
  createBtn.disabled = true;
  createBtn.textContent = "正在搜尋資料並撰寫…";
  statusText.textContent = "研究可能需要約 30–90 秒，請稍候，不要關閉頁面。";
  try {
    const response = await fetch(API_URL.replace(/\\/$/, "") + "/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: topic.value.trim(),
        style: style.value,
        format: format.value,
        direction: angle.value.trim()
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "服務暫時無法使用");
    showResult(data.text || "未取得文章內容。", data.sources || []);
    statusText.textContent = "完成。請檢查來源、數字與文章內容後再使用。";
    statusText.style.color = "#15803d";
  } catch (error) {
    statusText.textContent = "生成失敗：" + error.message + "。請確認後端網址與服務設定。";
    statusText.style.color = "#b91c1c";
  } finally {
    createBtn.disabled = false;
    createBtn.innerHTML = '<span>✳</span> AI 研究並生成文章 <span class="arrow">→</span>';
  }
});

$("copyBtn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("briefText").innerText);
    $("copyBtn").textContent = "已複製 ✓";
    setTimeout(() => $("copyBtn").textContent = "複製文章", 1600);
  } catch {
    $("copyBtn").textContent = "請手動選取複製";
  }
});

$("resetBtn").addEventListener("click", () => {
  result.classList.add("hidden");
  emptyState.classList.remove("hidden");
  document.querySelector(".draft-badge").textContent = "尚未生成";
  statusText.textContent = "輸入主題後開始研究。API 金鑰只存放在後端環境變數。";
  statusText.style.color = "";
  topic.focus();
});
