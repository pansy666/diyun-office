"use strict";

const $ = (id) => document.getElementById(id);
const icons = {
  drop: "M12 2.7C9 7.2 5.7 10 5.7 14.2a6.3 6.3 0 0 0 12.6 0C18.3 10 15 7.2 12 2.7ZM9 15.5l2 2 4-4",
  grid: "M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z",
  file: "M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6 M9 16h6",
  inbox: "M4 12l3-7h10l3 7v7H4z M4 12h5l1.5 3h3l1.5-3h5",
  workflow: "M9 3h6v5H9z M3 16h6v5H3z M15 16h6v5h-6z M12 8v4 M6 16v-4h12v4",
  info: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M12 11v5 M12 8h.01",
  calendar: "M4 6h16v14H4z M4 10h16 M8 4v4 M16 4v4 M8 14h2 M14 14h2",
  users: "M16 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M7 20v-3a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v3z M7 5a3 3 0 0 0 0 6 M5 13a4 4 0 0 0-2 4",
  chevron: "M9 6l6 6-6 6",
  plus: "M12 5v14 M5 12h14",
  spark: "M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z M19 3v4 M17 5h4",
  message: "M4 5h16v12H9l-5 4z M8 10h8 M8 13h5",
  "check-circle": "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M8 12l2.7 2.7L16 9",
  reset: "M5 9a8 8 0 1 1 0 6 M5 4v5h5",
  send: "M3 4l18 8-18 8 4-8z M7 12h14",
  close: "M6 6l12 12 M18 6L6 18"
};

function hydrateIcons(root = document) {
  for (const slot of root.querySelectorAll("[data-icon]")) {
    if (slot.firstChild || !icons[slot.dataset.icon]) continue;
    const icon = document.createElement("canvas");
    icon.className = "icon";
    icon.width = 72;
    icon.height = 72;
    icon.setAttribute("aria-hidden", "true");
    slot.append(icon);
    const context = icon.getContext("2d");
    context.scale(3, 3);
    context.lineCap = context.lineJoin = "round";
    context.lineWidth = 1.65;
    context.strokeStyle = getComputedStyle(slot).color;
    context.stroke(new Path2D(icons[slot.dataset.icon]));
  }
}

function drawOrbit() {
  const canvas = $("orbit");
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * pixelRatio;
  canvas.height = height * pixelRatio;
  const ctx = canvas.getContext("2d");
  ctx.scale(pixelRatio, pixelRatio);
  const x = width * 0.63;
  const y = height * 0.54;
  const r = Math.min(width * 0.38, height * 0.66);

  const glow = ctx.createRadialGradient(x, y, 3, x, y, r * 1.7);
  glow.addColorStop(0, "#b68eff69");
  glow.addColorStop(.52, "#9d68ff22");
  glow.addColorStop(1, "#9d68ff00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  for (let cx = 10; cx < width; cx += 17) {
    for (let cy = 10; cy < height; cy += 17) {
      ctx.fillStyle = "rgba(231,210,255," + Math.max(0, 0.23 - Math.hypot(cx - x, cy - y) / width * .31) + ")";
      ctx.fillRect(cx, cy, 1.2, 1.2);
    }
  }
  ctx.lineWidth = 1;
  const nodes = [[.99, .38, -.34, .37], [.84, .44, .47, 3.43], [1.22, .63, -.19, 5.25], [1.47, .81, .18, 2.77]];
  for (const [size, depth, tilt, point] of nodes) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.strokeStyle = "#e6cbff69";
    ctx.beginPath();
    ctx.ellipse(0, 0, r * size, r * depth, 0, 0, Math.PI * 2);
    ctx.stroke();
    const starX = Math.cos(point) * r * size;
    const starY = Math.sin(point) * r * depth;
    ctx.shadowBlur = 13;
    ctx.shadowColor = "#d9b0ff";
    ctx.fillStyle = "#f5e8ff";
    ctx.beginPath();
    ctx.arc(starX, starY, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-.16);
  ctx.shadowBlur = 28;
  ctx.shadowColor = "#c4a1ffb0";
  const tile = ctx.createLinearGradient(-34, -38, 35, 37);
  tile.addColorStop(0, "#e5ccffe0");
  tile.addColorStop(1, "#8958f3d0");
  ctx.fillStyle = tile;
  ctx.strokeStyle = "#eddbffbd";
  ctx.beginPath();
  ctx.roundRect(-35, -35, 70, 70, 18);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.translate(-18, -18);
  ctx.scale(1.5, 1.5);
  ctx.strokeStyle = "#fff5ff";
  ctx.lineWidth = 1.15;
  ctx.stroke(new Path2D(icons.spark));
  ctx.restore();
}

const timeZone = "Asia/Shanghai";
const calendarDate = new Intl.DateTimeFormat("sv-SE", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
const today = calendarDate.format(new Date());
function addDays(date, offset) {
  const result = new Date(date + "T00:00:00Z");
  result.setUTCDate(result.getUTCDate() + offset);
  return result.toISOString().slice(0, 10);
}
const relativeDate = (offset) => addDays(today, offset);
const statusLabels = { checking:"Agent 核验中", pending:"待审批", needsMaterials:"待员工补件", approved:"已通过", rejected:"已驳回" };
const roles = {
  manager: { id: "zhang", name: "张敏", title: "部门主管" },
  employee: { id: "zhao", name: "赵宁", title: "部门员工" }
};
const routes = { home: "工作台", records: "我的申请", pending: "待办审批", workflow: "Agent 流程" };
const defaultReply = "你好，我可以帮你找会议空档、预检报销材料、办理请假。试试说「帮我安排明天上午9点和赵宁开会」。";
const notices = {
  pending: "查询待审批申请", records: "查询我的申请", leave: "处理请假申请", suggestion: "生成审批建议",
  decision: "记录审批决定", general: "说明可办理的事项"
};

function sample(id, owner, name, type, offset, days, reason, status = "pending") {
  return { id, owner, name, type, start: relativeDate(offset), end: relativeDate(offset + days - 1), reason, status, comment: "" };
}

const initialRecords = [
  sample("OA-1043", "zhao", "赵宁", "年假", 2, 2, "个人休假，已和同事确认项目交接。"),
  sample("OA-1042", "lin", "林晓", "事假", 3, 1, "需要办理个人事务。"),
  sample("OA-1041", "xu", "许明", "病假", 0, 1, "身体不适，下午复诊。"),
  sample("OA-1040", "zhang", "张敏", "事假", -7, 1, "个人事务。", "approved"),
  sample("OA-1039", "zhang", "张敏", "年假", 8, 2, "家庭出行。"),
  sample("OA-1038", "zhao", "赵宁", "病假", -5, 1, "身体不适。", "approved")
];
const storeKey = "diyun-oa-workbench/v1";
function loadState() {
  try {
    return JSON.parse(localStorage.getItem(storeKey)) || {};
  } catch {
    return {};
  }
}
const previous = loadState();
const state = {
  officeItems: Array.isArray(previous.officeItems) ? previous.officeItems : [],
  role: previous.role === "manager" ? "manager" : "employee",
  records: Array.isArray(previous.records) ? previous.records : initialRecords,
  trace: Array.isArray(previous.trace) ? previous.trace : [],
  chats: previous.chats && typeof previous.chats === "object" ? previous.chats : {}
};
const person = () => roles[state.role];
const ownRecords = () => state.records.filter((record) => record.owner === person().id);
const canReview = (record) => state.role === "manager" && record.owner !== person().id && record.status === "pending";
const pendingRecords = () => state.role === "manager" ? state.records.filter(canReview) : ownRecords().filter(record => ["pending", "checking", "needsMaterials"].includes(record.status));
const getRecord = (id) => state.records.find((record) => record.id === id);
const canSee = (record) => record && (state.role === "manager" || record.owner === person().id);
const chatMessages = () => state.chats[state.role] ||= [{ role: "assistant", text: defaultReply }];
let toastTimer;
let lastPage;

function save() {
  try {
    localStorage.setItem(storeKey, JSON.stringify(state));
    return true;
  } catch {
    toast("浏览器存储不可用，刷新后可能丢失本次操作。");
    return false;
  }
}

function element(tag, className, text) {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (text !== undefined) result.textContent = text;
  return result;
}

function icon(name, className = "") {
  const slot = element("span", className);
  slot.dataset.icon = name;
  return slot;
}

function action(text, className, handler) {
  const button = element("button", className, text);
  button.type = "button";
  button.addEventListener("click", handler);
  return button;
}

function toast(text) {
  clearTimeout(toastTimer);
  $("toast").textContent = text;
  $("toast").hidden = false;
  toastTimer = setTimeout(() => { $("toast").hidden = true; }, 3200);
}

function tag(status, record) {
  return element("span", "tag " + status, record?.expense ? expenseStatus(record) : statusLabels[status]);
}
function compactDate(date) {
  return String(Number(date.slice(5, 7))) + "月" + Number(date.slice(8, 10)) + "日";
}
function period(record) {
  return compactDate(record.start) + (record.start === record.end ? "" : " 至 " + compactDate(record.end));
}
function numberOfDays(record) {
  return Math.round((Date.parse(record.end) - Date.parse(record.start)) / 86400000) + 1;
}

function navigate() {
  const requested = location.hash.slice(1);
  const page = Object.hasOwn(routes, requested) ? requested : "home";
  for (const section of document.querySelectorAll(".page")) section.classList.toggle("hidden", section.id !== page);
  for (const link of document.querySelectorAll("[data-page]")) {
    if (link.dataset.page === page) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  $("crumb").textContent = routes[page];
  document.title = "智能办公agent · " + routes[page];
  if (lastPage && lastPage !== page) window.scrollTo(0, 0);
  lastPage = page;
  if (page === "home") {
    drawOrbit();
    $("messages").scrollTop = $("messages").scrollHeight;
  }
  hydrateIcons();
}

function recordTrace(route, extra = []) {
  state.trace = [
    { name: "识别意图", description: notices[route] },
    { name: "任务路由", description: route === "suggestion" ? "核对申请及办理依据" : "选择对应的办公业务" },
    ...extra,
    { name: "生成回复", description: "将处理结果返回给用户" }
  ];
  save();
  renderTrace();
}

function renderTrace() {
  const trace = $("trace");
  trace.replaceChildren();
  if (!state.trace.length) {
    trace.append(element("p", "", "提交报销或办理其他业务后，可在这里查看实际执行步骤。"));
    return;
  }
  const list = element("ol");
  for (const step of state.trace) {
    const row = element("li");
    row.append(element("strong", "", step.name), " · " + step.description);
    list.append(row);
  }
  trace.append(list);
}

function renderChat() {
  const messages = $("messages");
  messages.replaceChildren();
  for (const message of chatMessages()) {
    const row = element("div", message.role === "user" ? "message is-user" : "message");
    if (message.role !== "user") row.append(icon("spark", "message-mark"));
    const bubble = element("div", "bubble", message.text);
    const record = message.recordId && getRecord(message.recordId);
    if (canSee(record)) bubble.append(action("查看申请", "message-action button button-secondary", () => showDetail(record.id)));
    if (message.steps?.length) {
      const details = element("details", "chat-steps");
      details.append(element("summary", "", "查看办理过程"), stepList(message.steps));
      bubble.append(details);
    }
    row.append(bubble);
    messages.append(row);
  }
  hydrateIcons(messages);
  messages.scrollTop = messages.scrollHeight;
}

function renderQueue(records) {
  const queue = $("quick-queue");
  queue.replaceChildren();
  if (!records.length) {
    queue.append(element("p", "empty", "暂无待处理申请。"));
    return;
  }
  for (const record of records.slice(0, 4)) {
    const item = action("", "queue-item", () => showDetail(record.id));
    const copy = element("span", "queue-copy");
    const name = state.role === "manager" ? record.name + " · " : "";
    copy.append(element("span", "queue-title", name + record.type), element("span", "queue-meta", period(record) + " · " + (record.kind ? record.type : numberOfDays(record) + "天")));
    item.append(element("span", "queue-avatar", record.name.slice(0, 1)), copy, tag(record.status, record));
    queue.append(item);
  }
}

function renderTable(target, records, pending) {
  const targetNode = $(target);
  targetNode.replaceChildren();
  if (!records.length) {
    const message = pending && state.role === "employee" ? "主管可以处理待办。你的申请状态可在「我的申请」查看。" : "这里暂时没有记录。";
    targetNode.append(element("div", "empty", message));
    return;
  }
  const columns = ["申请编号", pending ? "申请人" : "业务类型", "日期", "状态", "操作"];
  const wrap = element("div", "table-scroll");
  const table = element("table");
  const head = table.createTHead().insertRow();
  for (const column of columns) {
    const cell = element("th", "", column);
    cell.scope = "col";
    head.append(cell);
  }
  const body = table.createTBody();
  for (const record of records) {
    const row = body.insertRow();
    row.insertCell().textContent = record.id;
    row.insertCell().textContent = pending ? record.name + " · " + record.type : record.type;
    row.insertCell().textContent = period(record) + " · " + (record.kind ? record.type : numberOfDays(record) + "天");
    row.insertCell().append(tag(record.status, record));
    row.insertCell().append(action(pending ? "处理" : "查看", "button button-secondary", () => showDetail(record.id)));
  }
  wrap.append(table);
  targetNode.append(wrap);
}

function renderRecords() {
  const filter = $("record-filter").value;
  renderTable("record-list", ownRecords().filter((record) => filter === "all" || record.status === filter), false);
}

function render() {
  const manager = state.role === "manager";
  const pending = pendingRecords();
  const mine = ownRecords();
  $("role").value = state.role;
  $("profile-name").textContent = person().name;
  $("profile-role").textContent = person().title + " · 演示";
  $("greeting").textContent = person().name + "，你好。今天有什么需要处理？";
  $("avatar").textContent = person().name.slice(0, 1);
  $("metric-mine").textContent = mine.length;
  $("metric-pending").textContent = pending.length;
  $("metric-approved").textContent = mine.filter((record) => record.status === "approved").length;
  $("pending-label").textContent = manager ? "待我审批" : "等待审批";
  $("nav-count").textContent = manager ? pending.length : "";
  $("nav-count").hidden = !manager || !pending.length;
  $("queue-title").textContent = manager ? "待办审批" : "等待审批";
  $("queue-subtitle").textContent = manager ? "需要你处理的员工申请" : "你已提交的申请";
  const pendingLink = manager ? "#pending" : "#records";
  const reviewLink = $("workflow-review-link");
  reviewLink.href = pendingLink;
  reviewLink.firstElementChild.textContent = manager ? "打开待办审批" : "查看我的申请";
  $("queue-link").href = pendingLink;
  $("metric-pending").closest("a").href = pendingLink;
  const commands = ["安排明天上午9点和赵宁开会", "预检住宿费680元", "我想请假", "查询我的申请"];
  $("quick").replaceChildren(...commands.map((command) => action(command, "", () => send(command))));
  renderChat();
  renderQueue(pending);
  renderRecords();
  renderTable("pending-list", manager ? pending : [], true);
  $("review-history").hidden = !manager;
  if (manager) renderTable("reviewed-list", state.records.filter(r => r.owner !== person().id && ["approved","rejected","needsMaterials"].includes(r.status)), false);
  renderTrace();
  scheduleExpenseRecovery();
}

let leaveDraftListeners;
function openLeave(draft = {}) {
  $("leave-error").textContent = "";
  $("leave-form").reset();
  if (draft.type) $("leave-type").value = draft.type;
  $("leave-start").value = draft.start || today;
  $("leave-end").value = draft.end || draft.start || today;
  $("leave-reason").value = draft.reason || "";
  leaveDraftListeners?.abort();
  leaveDraftListeners = new AbortController();
  $("leave-polish").replaceChildren(polishControl($("leave-reason"), "申请理由", {
    category: () => $("leave-type").value, watch: $("leave-type"), signal: leaveDraftListeners.signal
  }));
  if (!$("leave-dialog").open) $("leave-dialog").showModal();
}

function submitLeave(event) {
  event.preventDefault();
  const start = $("leave-start").value;
  const end = $("leave-end").value;
  const reason = $("leave-reason").value.trim();
  if (end < start || !reason) {
    $("leave-error").textContent = end < start ? "结束日期应等于或晚于开始日期。" : "请填写请假原因。";
    return;
  }
  const next = Math.max(1043, ...state.records.map((record) => Number(record.id.split("-")[1]) || 0)) + 1;
  const record = { id: "OA-" + next, owner: person().id, name: person().name, type: $("leave-type").value, start, end, reason, status: "pending", comment: "" };
  state.records.unshift(record);
  chatMessages().push({ role: "assistant", text: "请假申请 " + record.id + " 已提交，当前状态为待审批。", recordId: record.id });
  recordTrace("leave", [{ name: "提交申请", description: "写入申请记录 " + record.id }]);
  $("leave-dialog").close();
  save();
  render();
  toast("已提交 " + record.id);
}

function adviceFor(record) {
  if (record.kind) return officeAdvice(record);
  const days = numberOfDays(record);
  const handoff = /交接|同事|代办/.test(record.reason);
  const needsReview = days > 1 && !handoff;
  const search = needsReview ? [{ name: "补查演示规则", description: "读取页面内置的多日请假交接核对项" }, { name: "修订建议", description: "加入工作交接和排班核对项" }] : [];
  recordTrace("suggestion", [
    { name: "生成初步建议", description: "读取 " + record.id + " 的假别、天数与申请事由" },
    { name: "评估依据", description: needsReview ? "多日申请的交接安排需要确认" : "已整理该申请的主要核对项" },
    ...search
  ]);
  let check = "核对排班及岗位覆盖情况";
  if (record.type === "年假") check += "，并核对剩余年假额度";
  if (record.type === "病假") check += "，并按公司制度确认是否需要材料";
  if (needsReview) check += "，以及请假期间的交接安排";
  if (handoff) check += "，申请中已提及交接";
  return "演示建议｜" + record.name + "申请" + days + "天" + record.type + "。建议先" + check + "。条件满足后可考虑批准，由主管确认最终决定。";
}

function addDetailRow(list, name, value) {
  const content = element("dd");
  content.append(value);
  list.append(element("dt", "", name), content);
}

function showDetail(id, openAdvice = false) {
  const record = getRecord(id);
  if (!canSee(record)) return;
  const dialog = $("detail-dialog");
  $("detail-id").textContent = record.id;
  const body = $("detail-body");
  const details = element("dl", "details");
  addDetailRow(details, "申请人", record.name);
  addDetailRow(details, "业务类型", record.type);
  addDetailRow(details, "日期", record.start + " 至 " + record.end + (record.kind ? "" : "（" + numberOfDays(record) + "天）"));
  addDetailRow(details, "事由", record.reason);
  addDetailRow(details, "状态", tag(record.status, record));
  if (record.comment) addDetailRow(details, "审批意见", record.comment);
  body.replaceChildren(details);
  if (record.expense) {
    body.append(expenseReviewPanel(record, canReview(record)), showExpenseHistory(record.expense));
    const ids = record.expense.policyIds;
    const policy = element("div");
    body.append(policy);
    libraryReady.then(() => {
      const sources = findEvidence(ids.join(" ")).filter(source => ids.includes(source.id));
      if (sources.length) policy.append(element("h3", "", "相关制度"), evidenceLinks(sources));
    });
    if (canSupplement(record)) {
      const employeeActions = element("div", "dialog-actions");
      employeeActions.append(action("补件并重新提交", "button button-primary", () => openExpenseSupplement(record)));
      if (record.status === "rejected") {
        employeeActions.append(action("申请人工复核", "button button-secondary", () => {
          if (getRecord(id) !== record || !canSupplement(record) || record.status !== "rejected") return;
          if (updateExpenseRecord(record, "pending", "员工", "申请人工复核", "员工对自动驳回申请人工复核，请主管核对原申请及驳回记录。")) {
            refreshExpenseResult(id);
            toast(id + " 已提交人工复核。");
          }
        }));
      }
      body.append(employeeActions);
    }
  }

  if (canReview(record)) {
    const advice = element("div", "advice");
    advice.hidden = true;
    const text = element("p");
    const workflow = element("a", "subtle-link", "查看 Agent 轨迹");
    workflow.href = "#workflow";
    workflow.addEventListener("click", () => dialog.close());
    advice.append(text, workflow);
    let reviewRun = 0;
    const showAdvice = async () => {
      const currentRun = ++reviewRun;
      text.textContent = adviceFor(record);
      advice.hidden = false;
      const query = (record.type + " " + record.reason).slice(0,400);
      await libraryReady;
      const refs = findEvidence(query + " " + (record.kind === "expense" ? "凭证 审批" : ""));
      advice.querySelector(".evidence-links")?.remove();
      if (refs.length) advice.append(evidenceLinks(refs));
      if (modelAvailable() && refs.length) {
        try {
          const reply = await answerFromEvidence(query, refs, "审批预审");
          if (currentRun === reviewRun) text.append("\n模型核对摘要：" + reply);
        } catch (error) {
          if (currentRun === reviewRun) text.append("\n" + error.message);
        }
      }
    };
    const inspect = action("获取审批建议", "button button-secondary", showAdvice);
    const form = element("form", "decision-form");
    const label = element("label", "", "审批意见");
    const comment = element("textarea");
    comment.rows = 2;
    comment.maxLength = 300;
    comment.placeholder = "填写审批意见（可选）";
    label.append(comment);
    const controls = element("div", "dialog-actions");
    if (record.expense) {
      controls.append(action("要求补件", "button button-secondary", () => decide(id, "needsMaterials", comment.value)));
    }
    controls.append(action("驳回", "button button-danger", () => decide(id, "rejected", comment.value)), action("批准", "button button-primary", () => decide(id, "approved", comment.value)));
    const item = state.officeItems.find(entry => entry.recordId === id);
    const missingLodgingList = record.expense
      ? record.expense.materials.some(material => material.label === "住宿清单" && !material.name)
      : item?.category === "住宿" && item.receipt === "invoiceOnly";
    const suggestion = missingLodgingList && action(
      "以缺住宿清单为由起草", "button button-secondary", () => {
        comment.value = "缺材料";
        comment.dispatchEvent(new Event("input"));
        form.querySelector(".draft-missing-material").value = "住宿清单";
        comment.focus();
      });
    const writer = polishControl(comment, "审批意见", {expense: record.kind === "expense", lodging: record.kind === "expense" && record.reason.startsWith("住宿")});
    form.append(label);
    if (suggestion) form.append(suggestion);
    form.append(writer, controls);
    form.addEventListener("submit", (event) => event.preventDefault());
    if (record.expense) body.append(form);
    else {
      body.append(inspect, advice, form);
      if (openAdvice) showAdvice();
    }
  }
  if (!dialog.open) dialog.showModal();
}

function decide(id, status, comment) {
  const record = getRecord(id);
  if (!record || !canReview(record)) {
    toast("此申请当前无法审批。");
    return;
  }
  const reason = comment.trim();
  if (status === "needsMaterials" && !record.expense) return;
  if (status !== "approved" && !reason) { window.alert(status === "needsMaterials" ? "请填写具体需要补充的材料。" : "请填写驳回理由，方便员工修改。"); return; }
  if (record.expense) {
    const actions = {approved:"人工批准", rejected:"人工驳回", needsMaterials:"要求补件"};
    if (!updateExpenseRecord(record, status, "主管", actions[status], reason || "主管已确认本次报销。")) return;
  } else {
    record.status = status;
    record.comment = reason;
  }
  recordTrace("decision", [{ name: "审批操作", description: record.id + " · " + statusLabels[status] }]);
  $("detail-dialog").close();
  save();
  render();
  toast(record.id + " " + statusLabels[status]);
}

function parseDraft(message) {
  const type = message.match(/年假|事假|病假|婚假|产假|丧假/)?.[0];
  const dates = Array.from(message.matchAll(/\b\d{4}-\d{2}-\d{2}\b|后天|明天|今天/g), ([date]) => {
    if (date === "今天") return today;
    if (date === "明天") return relativeDate(1);
    if (date === "后天") return relativeDate(2);
    const parsed = new Date(date + "T00:00:00Z");
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date ? date : "";
  }).filter(Boolean);
  const duration = message.match(/(\d{1,2}|[一二两三四五六七八九十])\s*天/);
  const chinese = " 一二三四五六七八九十";
  const count = duration ? (duration[1] === "两" ? 2 : Number(duration[1]) || chinese.indexOf(duration[1])) : 0;
  const start = dates[0];
  const end = dates[1] || (start && count > 0 ? addDays(start, count - 1) : start);
  const reason = message.match(/(?:原因[是：:]?|因为)\s*(.+)/)?.[1];
  return { type, start, end, reason };
}

function summarise(records, empty) {
  if (!records.length) return empty;
  return records.slice(0, 5).map((record) => record.id + " · " + record.name + " · " + record.type + " · " + period(record) + " · " + expenseStatus(record)).join("\n") +
    (records.length > 5 ? "\n其余记录可在左侧导航查看。" : "");
}

function respond(message) {
  const kind = /报销/.test(message) ? "expense" : /会议/.test(message) ? "meeting" : "";
  if (kind && /查|进度|状态/.test(message) && /申请|进度|状态/.test(message) && !/OA-\d+/i.test(message)) {
    recordTrace("records", [{ name: "查询申请", description: "读取当前身份的" + (kind === "expense" ? "报销" : "会议") + "申请" }]);
    return {text: summarise(ownRecords().filter(record => record.kind === kind), "当前身份暂无此类申请。")};
  }
  const scene = /OA-\d+/i.test(message) ? "" : officeIntent(message);
  if (scene) {
    const result = openOffice(scene, message);
    return { text: result };
  }
  const id = message.match(/OA-\d+/i)?.[0].toUpperCase();
  const record = id ? getRecord(id) : pendingRecords()[0];
  if (/建议|怎么(?:审批|处理)|分析/.test(message)) {
    if (record && canReview(record)) return { text: adviceFor(record), recordId: record.id };
    recordTrace("suggestion");
    return { text: "当前没有可提供建议的待审批申请。主管可以在「待办审批」中选择一条申请。" };
  }
  if (/查|状态|进度/.test(message) && id) {
    recordTrace("records", [{ name: "查询申请", description: "按编号读取可访问的申请" }]);
    return { text: canSee(record) ? summarise([record], "") : "没有找到你可查看的申请 " + id + "。", recordId: canSee(record) ? record.id : undefined };
  }
  if (/^(?:请)?(?:批准|同意|拒绝|驳回)|帮我(?:批准|同意|驳回)/.test(message)) {
    recordTrace("decision", [{ name: "审批确认", description: "提供申请详情，等待主管确认" }]);
    return record && canReview(record)
      ? { text: "请打开 " + record.id + "，核对申请并确认审批决定。", recordId: record.id }
      : { text: "未找到可审批的申请。请切换到主管视角，在待办中选择申请。" };
  }
  if (/待办|待审批|待处理/.test(message)) {
    recordTrace("pending", [{ name: "查询待办", description: "读取当前身份可见的待审批记录" }]);
    return { text: summarise(pendingRecords(), "目前没有待审批申请。") };
  }
  if (/查询|进度|我的申请|申请状态/.test(message)) {
    recordTrace("records", [{ name: "查询申请", description: "读取当前身份的申请" }]);
    return { text: summarise(ownRecords(), "你还没有申请记录。") };
  }
  if (/请假|年假|事假|病假|婚假|产假|丧假/.test(message)) {
    recordTrace("leave", [{ name: "准备申请", description: "提取请假信息，等待用户确认提交" }]);
    return { text: "我已经打开请假表单。请核对日期和事由，确认后提交。", draft: parseDraft(message) };
  }
  recordTrace("general");
  return { text: "试试「安排明天上午9点和赵宁开会」「预检住宿费680元」「查询办公记录」或「我想请假」。" };
}

function send(value) {
  const text = value.trim();
  if (!text) return;
  const messages = chatMessages();
  messages.push({ role: "user", text });
  const reply = respond(text);
  messages.push({ role: "assistant", text: reply.text, recordId: reply.recordId, steps: state.trace.slice() });
  if (messages.length > 80) messages.splice(0, messages.length - 80);
  $("chat-input").value = "";
  save();
  renderChat();
  if (reply.draft) openLeave(reply.draft);
}

$("today").textContent = new Intl.DateTimeFormat("zh-CN", { timeZone, month: "long", day: "numeric", weekday: "long" }).format(new Date());
function switchRole(role) {
  state.role = role;
  state.trace = [];
  save();
  render();
  toast("已切换为" + (state.role === "manager" ? "主管" : "员工") + "视角");
}
$("role").addEventListener("change", (event) => switchRole(event.target.value));
$("chat-form").addEventListener("submit", (event) => {
  event.preventDefault();
  send($("chat-input").value);
});
$("clear-chat").addEventListener("click", () => {
  state.chats[state.role] = [{ role: "assistant", text: defaultReply }];
  save();
  renderChat();
});
$("focus-chat").addEventListener("click", () => $("chat-input").focus());
$("record-filter").addEventListener("change", renderRecords);
$("leave-form").addEventListener("submit", submitLeave);
$("leave-start").addEventListener("change", () => {
  if ($("leave-end").value < $("leave-start").value) $("leave-end").value = $("leave-start").value;
});
for (const button of document.querySelectorAll("[data-open-form]")) button.addEventListener("click", () => openLeave());
for (const button of document.querySelectorAll("[data-close]")) button.addEventListener("click", () => $(button.dataset.close).close());
window.addEventListener("hashchange", navigate);
new ResizeObserver(drawOrbit).observe($("orbit"));
initAssistant();
initOffice();
render();
navigate();


window.addEventListener("storage", event => {
  if(event.key !== storeKey || !event.newValue) return;
  const latest = JSON.parse(event.newValue);
  state.records = latest.records;
  state.officeItems = latest.officeItems || [];
  render();
  if ($("detail-dialog").open && $("detail-id").textContent) showDetail($("detail-id").textContent);
});
