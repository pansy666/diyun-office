"use strict";

let browserModel = null;
let modelSession = new AbortController();
let library = null;
let libraryReady;
const modelAvailable = () => Boolean(browserModel || service.model);

function updateModelStatus() {
  $("model-settings").textContent = browserModel ? "模型已连接" : "配置模型";
  $("forget-model").disabled = !browserModel;
}

function clearBrowserModel() {
  modelSession.abort();
  modelSession = new AbortController();
  browserModel = null;
  $("model-key").value = "";
  updateModelStatus();
}

async function browserCompletion(system, content, structured = false) {
  const config = browserModel;
  if (!config) throw new Error("请先配置模型。");
  const body = {model: config.name, messages: [{role:"system",content:system},{role:"user",content}]};
  if (new URL(config.endpoint).origin === "https://api.deepseek.com") {
    body.thinking = {type:"disabled"};
  }
  if (structured) body.response_format = {type:"json_object"};
  let response;
  try {
    response = await fetch(config.endpoint, {
      method:"POST", headers:{"Content-Type":"application/json", Authorization:"Bearer " + config.key},
      body:JSON.stringify(body), credentials:"omit", redirect:"error", cache:"no-store",
      signal:AbortSignal.any([modelSession.signal, AbortSignal.timeout(35000)])
    });
  } catch {
    throw new Error("模型连接失败或请求被取消。请核对 HTTPS 地址、跨域权限和网络。");
  }
  if (!response.ok) throw new Error("模型拒绝请求（HTTP " + response.status + "）。请核对权限、额度和模型名称。");
  const data = await response.json();
  const answer = data.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.trim()) throw new Error("模型没有返回可用内容。");
  return structured ? JSON.parse(answer) : answer.trim();
}

function initModelSettings() {
  const dialog = $("model-dialog");
  $("model-settings").onclick = () => {
    $("model-status").textContent = browserModel ? "当前页面已配置模型。" : "";
    dialog.showModal();
  };
  $("model-form").onsubmit = async event => {
    event.preventDefault();
    const status = $("model-status");
    const button = event.submitter;
    let endpoint;
    try {
      const address = new URL($("model-endpoint").value.trim());
      if (address.protocol !== "https:" || address.username || address.password || address.search || address.hash) throw Error();
      endpoint = address.href;
    } catch {
      status.textContent = "请输入不含凭据、参数或片段的 HTTPS API 地址。";
      return;
    }
    const key = $("model-key").value.trim();
    const name = $("model-name").value.trim();
    if (!key || !name) { status.textContent = "请输入模型名称和密钥。"; return; }
    clearBrowserModel();
    browserModel = {endpoint, name, key};
    const selected = browserModel;
    button.disabled = true;
    status.textContent = "正在测试连接…";
    try {
      await browserCompletion("Reply with OK.", "Connection test.");
      if (browserModel === selected) {
        status.textContent = "连接成功。密钥只在当前页面内存中。";
        updateModelStatus();
      }
    } catch (error) {
      if (browserModel === selected) {
        clearBrowserModel();
        status.textContent = error.message;
      }
    } finally { button.disabled = false; }
  };
  $("forget-model").onclick = () => {
    clearBrowserModel();
    $("model-status").textContent = "当前页面的密钥已清除。";
  };
  dialog.addEventListener("close", () => { $("model-key").value = ""; });
  window.addEventListener("pagehide", clearBrowserModel);
  updateModelStatus();
}

function findEvidence(question, context = "") {
  if (!library) return [];
  const rank = (doc, section) => {
    const weight = text => section.keywords.reduce((n, word) => n + (text.includes(word) ? (word.length > 2 ? 3 : 2) : 0), 0);
    return weight(question) * 4 + weight(context) +
      (question.includes(section.id) ? 20 : 0) +
      (doc.type === "模拟案例" && !/案例|历史|类似|怎么处理/.test(question) ? -2 : 0);
  };
  return library.documents.flatMap(doc => doc.sections.map(s => ({...s, document:doc.title, version:library.version, type:doc.type, file:doc.file, score:rank(doc,s)})))
    .filter(s => s.score > 0).sort((a,b) => b.score-a.score).slice(0,5);
}

const reference = source => "《" + source.document + "》" + source.version + " · " + source.id;

function evidenceLinks(sources) {
  const list = element("ul", "evidence-links");
  for (const source of sources) {
    const li = element("li");
    const anchor = element("a", "subtle-link", reference(source));
    anchor.href = "./knowledge/" + source.file;
    anchor.download = source.file;
    li.append(anchor, element("p", "", source.text));
    list.append(li);
  }
  return list;
}

async function answerFromEvidence(question, sources, kind) {
  if (!sources.length) return "现有资料里没有找到足够依据，请补充单据、材料名称或制度主题。";
  const prompt = "你是办公制度助手。仅依据提供的条款和已确认事实用中文回答，引用原有条款编号。模拟案例仅作参考。不得捏造材料、数值或审批决定。明确区分需要确认的事项。";
  const content = JSON.stringify({任务:kind,问题:question,依据:sources.map(s=>({条款:reference(s),类别:s.type,正文:s.text}))});
  if (browserModel) return browserCompletion(prompt, content);
  if (service.model) return (await api("synthesize", {text:question, ids:sources.map(s=>s.id), kind, session:kind === "制度问答" ? threadKey() : null})).answer;
  return "已找到相关依据。可按下列条款核对" + (kind === "审批预审" ? "，由主管确认处理意见。" : "。");
}

function renderLibrary() {
  const query = $("library-filter").value.trim().toLowerCase();
  const container = $("library-list");
  container.replaceChildren();
  if (!library) { container.textContent = "知识库暂时不可用，请刷新后重试。"; return; }
  for (const doc of library.documents) {
    const sections = doc.sections.filter(s => !query || (doc.title + " " + s.id + " " + s.title + " " + s.text).toLowerCase().includes(query));
    if (!sections.length) continue;
    const card = element("details", "activity-row");
    card.append(element("summary", "", doc.title + " · " + doc.type + " · " + library.version));
    card.append(evidenceLinks(sections.map(s => ({...s, document:doc.title, version:library.version, file:doc.file}))));
    container.append(card);
  }
  if (!container.childNodes.length) container.textContent = "没有匹配的文档。";
}

function initLibrary() {
  libraryReady = fetch("./knowledge.json?v=expense-agents-1").then(response => {
    if (!response.ok) throw Error("知识库不可用");
    return response.json();
  }).then(data => { library = data; }).catch(() => {});
  $("library-filter").oninput = renderLibrary;
  $("library-open").onclick = async () => {
    $("library-dialog").showModal();
    await libraryReady;
    renderLibrary();
  };
}

