const $ = (id) => document.getElementById(id);
const topic = $("topic");
const angle = $("angle");
const researchData = $("researchData");
const style = $("style");
const format = $("format");
const result = $("result");
const emptyState = $("emptyState");
const statusText = $("statusText");

function makePrompt() {
  const subject = topic.value.trim();
  const isThread = format.value === "thread";
  const formName = isThread ? "多則 Threads 串文" : "單篇 Threads 貼文";
  const direction = angle.value.trim() || "從讀者最值得關注的角度切入，兼顧產業脈絡、重要事實與後續觀察。";
  const materials = researchData.value.trim() || "目前沒有提供資料。請先使用可用的網路搜尋功能，優先查找公司公告、政府／監管機關、交易所、財報與可信媒體等來源。";
  return [
    "你是一位嚴謹的產業研究員與 Threads 編輯。請先研究，再撰寫，不要直接憑印象回答。",
    "【研究主題】\n" + subject,
    "【內容風格】\n" + style.value,
    "【交付形式】\n" + formName,
    "【補充方向】\n" + direction,
    "【我提供的研究資料】\n" + materials,
    "【研究規範】\n若有網路搜尋能力，請先搜尋最新且可核實的一手來源，包括公司公告、財報、政府／監管機關及交易所資料，再以可信媒體補充。逐項核對日期、數字、幣別、單位與比較基準。重要事實附上可點擊的來源連結與日期。若無法查證，請明確說明；不可捏造資料或引用。",
    "【分析規範】\n清楚區分已確認事實、分析推論與市場觀點。若涉及股價，請交代觀察期間、起訖價格或漲跌幅的計算基準，不把相關性寫成因果關係。資料不足時直接指出限制。",
    "【寫作規範】\n使用自然的繁體中文，口語但保有專業度，先講重點，句子長短交錯。能白話直說就直說，不用刻意修辭和隱喻。不用「首先、其次、總結、值得注意的是」這類制式過渡詞，少用條列，寫成自然的段落。開頭要吸引人，但不能誤導或誇大。",
    "【輸出格式】\n先簡短說明研究結論與資料限制（這部分不是貼文），再提供完整草稿。" + (isThread
      ? "請寫成多則串文，標示 1/N、2/N（N 為總則數），每則只講一個重點，整體有故事線。每則最後直接附上該則使用的來源名稱與連結。"
      : "請寫成一篇完整貼文，不要分則或編號。文末附上來源名稱與連結。"),
    "【字數限制】\n" + (isThread ? "每一則" : "整篇") + "含來源連結不可超過 500 字元（Threads 上限）。超過就刪減" + (isThread ? "或拆成下一則" : "") + "。",
    "【重要限制】\n只產生草稿，不要自動發布。不要虛構個人經驗、引言或數據。"
  ].join("\n\n");
}

function showResult(text) {
  $("resultStyle").textContent = style.value;
  $("resultFormat").textContent = format.value === "thread" ? "多則串文" : "單篇貼文";
  $("briefText").textContent = text;
  $("sourcesBox").classList.add("hidden");
  emptyState.classList.add("hidden");
  result.classList.remove("hidden");
  document.querySelector(".draft-badge").textContent = "指令已建立";
  $("resultTitle").textContent = "ChatGPT 研究與寫作指令";
}

function clearAll() {
  topic.value = "";
  angle.value = "";
  researchData.value = "";
  style.selectedIndex = 0;
  format.value = "thread";
  result.classList.add("hidden");
  emptyState.classList.remove("hidden");
  document.querySelector(".draft-badge").textContent = "尚未生成";
  statusText.textContent = "不需要 API Key，也不會在此網站自動呼叫付費服務。";
  statusText.style.color = "";
  topic.focus();
}

$("createBtn").addEventListener("click", () => {
  if (!topic.value.trim()) {
    topic.focus();
    topic.setCustomValidity("請先輸入文章主題");
    topic.reportValidity();
    topic.addEventListener("input", () => topic.setCustomValidity(""), { once: true });
    return;
  }
  showResult(makePrompt());
  statusText.textContent = "指令已準備好。複製後貼到 ChatGPT，並確認研究來源與數字。";
  statusText.style.color = "#15803d";
});

$("briefBtn").addEventListener("click", clearAll);

$("copyBtn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("briefText").innerText);
    $("copyBtn").textContent = "已複製 ✓";
    setTimeout(() => $("copyBtn").textContent = "複製指令", 1600);
  } catch {
    $("copyBtn").textContent = "請手動選取複製";
  }
});

$("resetBtn").addEventListener("click", () => {
  result.classList.add("hidden");
  emptyState.classList.remove("hidden");
  document.querySelector(".draft-badge").textContent = "尚未生成";
  statusText.textContent = "修改左側內容後，再次產生 ChatGPT 指令。";
  statusText.style.color = "";
  topic.focus();
});
