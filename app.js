const $ = (id) => document.getElementById(id);
const topic = $("topic");
const angle = $("angle");
const style = $("style");
const format = $("format");
const result = $("result");
const emptyState = $("emptyState");

$("createBtn").addEventListener("click", () => {
  const subject = topic.value.trim();
  if (!subject) {
    topic.focus();
    topic.setCustomValidity("請先輸入文章主題");
    topic.reportValidity();
    topic.addEventListener("input", () => topic.setCustomValidity(""), { once: true });
    return;
  }
  const formName = format.value === "thread" ? "多則串文" : "單篇貼文";
  const direction = angle.value.trim() || "由公開且可信的資料出發，整理重要事實、產業脈絡與後續觀察。";
  const brief = [
    "【寫作主題】\n" + subject,
    "【內容風格】\n" + style.value,
    "【文章形式】\n" + formName,
    "【補充方向】\n" + direction,
    "【研究要求】\n先搜尋一手資料與可信媒體報導；核對日期、數字、單位及比較基準。清楚區分已確認事實、推論與市場觀點。若資料不足，明確標示，不得自行補造。",
    "【寫作要求】\n使用自然、易讀的繁體中文。開頭提出讀者值得關注的切入點；每段聚焦一個重點；避免誇張標題、空泛結論與機械式條列。串文需有連貫脈絡，單篇需控制在 Threads 字數限制內。",
    "【交付內容】\n提供完整貼文、各則字數、資料來源連結，以及需要讀者留意的資料限制。",
    "【發布設定】\n只產生草稿，不得自動發布。"
  ].join("\n\n");
  $("resultStyle").textContent = style.value;
  $("resultFormat").textContent = formName;
  $("briefText").textContent = brief;
  emptyState.classList.add("hidden");
  result.classList.remove("hidden");
  document.querySelector(".draft-badge").textContent = "寫作需求已建立";
  $("resultTitle").textContent = "你的寫作 Brief";
});

$("copyBtn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("briefText").innerText);
    $("copyBtn").textContent = "已複製 ✓";
    setTimeout(() => $("copyBtn").textContent = "複製寫作需求", 1600);
  } catch {
    $("copyBtn").textContent = "請手動選取複製";
  }
});
$("resetBtn").addEventListener("click", () => {
  result.classList.add("hidden");
  emptyState.classList.remove("hidden");
  document.querySelector(".draft-badge").textContent = "尚未生成";
  topic.focus();
});