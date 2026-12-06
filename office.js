"use strict";

const staff = { zhang: "张敏", zhao: "赵宁", lin: "林晓", xu: "许明" };
const expenseCategories = ["住宿", "餐费", "市内交通"];
let officeMode = "";
let proposal;
let expenseRevision;

function officeIntent(text) {
  if (/办公记录|我的会议|查询会议|预检记录|会议记录|会议预约记录/.test(text)) return "log";
  if (/会议|排期|开会|约会时间/.test(text)) return "meeting";
  if (/报销|住宿|餐费|交通费|差旅费|出差.*(?:元|块)|住[一二两三四五六七八九十0-9]+晚/.test(text)) return "expense";
  return "";
}

function stepList(steps) {
  const list = element("ol", "step-list");
  for (const step of steps) {
    const item = element("li");
    item.append(element("strong", "", step.name), element("span", "", step.description));
    list.append(item);
  }
  return list;
}

function setOfficeTrace(steps) {
  state.trace = steps;
  save();
  renderTrace();
}

function field(label, name, control) {
  control.name = name;
  control.required = true;
  const wrap = element("label");
  wrap.append(document.createTextNode(label), control);
  return wrap;
}

function input(type, value, settings = {}) {
  const node = element("input");
  node.type = type;
  node.value = value;
  Object.assign(node, settings);
  return node;
}

function select(values, value) {
  const node = element("select");
  for (const [key, label] of values) node.add(new Option(label, key));
  node.value = value;
  return node;
}

function timeText(minutes) {
  return String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0");
}

function meetingFields(text) {
  const date = parseDraft(text).start || relativeDate(1);
  const hour = text.match(/(上午|下午|晚上)?\s*(\d{1,2})\s*(?:点(半|[0-5]?\d分?)?|[:：]([0-5]\d))/);
  let time = 540;
  if (hour) {
    let h = Number(hour[2]);
    if (/下午|晚上/.test(hour[1]) && h < 12) h += 12;
    const minute = hour[3] === "半" ? 30 : parseInt(hour[3] || hour[4] || "0", 10);
    if (h <= 23 && minute < 60) time = h * 60 + minute;
  }
  const duration = /60\s*分钟|一小时|1\s*小时/.test(text) ? "60" : "30";
  const names = Object.entries(staff).filter(([id]) => id !== person().id);
  const named = names.filter(([, name]) => text.includes(name));
  const participants = element("fieldset", "participants full");
  participants.append(element("legend", "", "邀请同事（可多选）"));
  for (const [id, name] of names) {
    const checkbox = input("checkbox", id);
    checkbox.name = "attendee";
    checkbox.checked = named.length ? named.some(([key]) => key === id) : id === names[0][0];
    const label = element("label");
    label.append(checkbox, name);
    participants.append(label);
  }
  const topic = field("会议主题", "topic", input("text", "项目同步", {maxLength: 60}));
  topic.className = "full";
  return [topic, participants, field("首选日期", "date", input("date", date, { min: today })), field("首选时间", "time", input("time", timeText(time))), field("会议时长", "duration", select([["30","30 分钟"],["60","60 分钟"]], duration))];
}

function expenseFields(text, expense) {
  const draft = expense ? {category:expense.category, amount:expense.claimedFields.cents / 100,
    quantity:expense.claimedFields.quantity, invoiceDate:expense.claimedFields.invoiceDate,
    receipt:expense.receipt, destination:expense.claimedFields.destination, note:expense.note} : deterministicExpense(text);
  const category = select([["", "请选择"], ...expenseCategories.map(name => [name,name])], draft.category || (text ? "" : "住宿"));
  const reason = element("textarea");
  reason.id = "office-reason";
  reason.rows = 2;
  reason.maxLength = 300;
  reason.value = draft.note || "";
  reason.placeholder = "例如：到北京参加客户项目验收";
  const fields = [
    field("费用类型", "category", category),
    field("总金额（元）", "amount", input("number", draft.amount || "", {min:".01",max:"9999999",step:".01"})),
    field("数量（晚 / 人次 / 天）", "quantity", input("number", draft.quantity || (text ? "" : "1"), {min:"1",max:"999",step:"1"})),
    field("凭证准备情况", "receipt", select([["unknown","待核对"],["yes","凭证齐全"],["invoiceOnly","仅有发票"],["no","缺少凭证"]], draft.receipt || "unknown")),
    field("出差地点（选填）", "destination", input("text", draft.destination || "", {maxLength:40})),
    field("开票日期（选填）", "invoiceDate", input("date", draft.invoiceDate || ""))
  ];
  for (const field of fields.slice(-2)) field.firstElementChild.required = false;
  const purpose = field("公务事由（供审批核对）", "note", reason);
  reason.required = false;
  purpose.className = "full";
  const writer = polishControl(reason, "申请理由");
  writer.classList.add("full");
  const exception = element("label", "expense-exception full");
  const checkbox = input("checkbox", "yes", {name:"exception", checked:Boolean(expense?.exception)});
  exception.append(checkbox, "本单有需要主管确认的特殊情况");
  fields.push(purpose, writer, exception);
  return fields;
}

function openOffice(mode, text = "", revision = null, retained = {}) {
  officeMode = mode;
  proposal = null;
  expenseRevision = revision && {id:revision.id, key:revision.expense.key, status:revision.status};
  const titles = { meeting: "会议申请", expense: "报销申请", log: "办公记录" };
  const hints = { meeting: "检查示例同事日历、已批请假和会议室 A 的占用情况。", expense: revision
    ? revision.id + " · " + revision.comment + " · 补件后仍使用原申请编号。"
    : "填报 Agent 帮你提取字段、核对材料。确认提交后，审批 Agent 开始核验。", log: "当前身份在本浏览器中的会议和报销申请。" };
  $("office-title").textContent = titles[mode];
  $("office-subtitle").textContent = hints[mode];
  $("office-result").replaceChildren();
  $("expense-assistant").replaceChildren();
  const roleAction = $("office-role-action");
  const needsEmployee = mode !== "log" && state.role === "manager";
  roleAction.replaceChildren();
  roleAction.hidden = !needsEmployee;
  $("office-form").hidden = mode === "log" || needsEmployee;
  if (needsEmployee) {
    $("office-subtitle").textContent = "员工发起申请，主管在「待办审批」处理。";
    roleAction.append(action("切换为员工并填写申请", "button button-primary", () => {
      switchRole("employee");
      openOffice(mode, text);
    }));
    setOfficeTrace([{ name: "任务分派", description: "等待切换为员工以发起申请" }]);
    if (!$("office-dialog").open) $("office-dialog").showModal();
    return "请切换为员工并填写申请。";
  }
  if (mode === "log") {
    const items = state.officeItems.filter((item) => state.role === "manager" || item.owner === person().id || item.attendees?.includes(person().id));
    for (const item of items) {
      const row = element("article", "activity-row");
      row.append(element("strong", "", item.title), element("p", "", item.summary));
      const details = element("details", "chat-steps");
      details.append(element("summary", "", "查看办理依据"), stepList(item.steps));
      row.append(details);
      const linked = item.recordId && getRecord(item.recordId);
      if (linked) row.append(element("p", "", linked.id + " · " + expenseStatus(linked) + (linked.comment ? " · " + linked.comment : "")));
      else if (item.owner === person().id && state.role === "employee") row.append(action("提交主管审批", "button button-secondary", () => { registerOffice(item); save(); render(); openOffice("log"); }));
      $("office-result").append(row);
    }
    if (!items.length) $("office-result").append(element("p", "empty", "还没有办公记录。提交会议或报销申请后会显示在这里。"));
    setOfficeTrace([{ name: "查询办公记录", description: "读取当前身份参与的 " + items.length + " 条会议或预检记录" }]);
  } else {
    $("office-fields").replaceChildren(...(mode === "meeting" ? meetingFields(text) : expenseFields(text, revision?.expense)));
    if (mode === "expense") $("expense-assistant").append(expenseAssistant(text, retained));
    $("plan-btn").textContent = mode === "meeting" ? "查找可用时段" : "核对报销条件";
    setOfficeTrace([{ name: "任务分派", description: "选择「" + titles[mode] + "」，提取已有信息并等待核对" }]);
  }
  if (!$("office-dialog").open) $("office-dialog").showModal();
  return mode === "log" ? "已打开当前身份的办公记录。" : "已打开「" + titles[mode] + "」。核对信息后即可运行检查。";
}

function conflict(date, begin, end, attendees) {
  const weekday = new Date(date + "T12:00:00Z").getUTCDay();
  if (weekday === 0 || weekday === 6) return "周末";
  if (begin < 540 || end > 1080 || (begin < 780 && end > 720)) return "超出办公时段或与午休重叠";
  const overlap = (start, finish) => begin < finish && end > start;
  const leave = state.records.find((r) => attendees.includes(r.owner) && !r.kind && r.status === "approved" && r.start <= date && date <= r.end);
  if (leave) return leave.name + "已有获批请假";
  if (attendees.includes("zhao") && overlap(540, 570)) return "赵宁有晨会（09:00–09:30）";
  if (overlap(840, 900)) return "会议室 A 已被部门例会预订（14:00–15:00）";
  const booked = state.officeItems.find((item) => item.kind === "meeting" && getRecord(item.recordId)?.status !== "rejected" && item.date === date && overlap(item.begin, item.end));
  if (booked) return "会议室 A 已预约「" + booked.topic + "」";
  return "";
}

function meetingPlan(data) {
  const attendees = [person().id, ...data.getAll("attendee")];
  if (attendees.length < 2) throw new Error("请至少选择一位同事。");
  const topic = data.get("topic").trim();
  if (!topic) throw new Error("请填写会议主题。");
  const date = data.get("date");
  const [hours, minutes] = data.get("time").split(":").map(Number);
  const requested = hours * 60 + minutes;
  const duration = Number(data.get("duration"));
  const now = new Date();
  const china = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now).split(":").map(Number);
  const elapsed = (day, begin) => day === today && begin <= china[0] * 60 + china[1];
  const firstConflict = elapsed(date, requested) ? "首选时间已过" : conflict(date, requested, requested + duration, attendees);
  let slot;
  if (!firstConflict) slot = {date, begin: requested};
  for (let offset = 0; !slot && offset < 7; offset++) {
    const day = addDays(date, offset);
    const earliest = offset ? 540 : Math.max(540, Math.ceil(requested / 30) * 30);
    for (let begin = earliest; begin + duration <= 1080; begin += 30) {
      if (!elapsed(day, begin) && !conflict(day, begin, begin + duration, attendees)) { slot = {date: day, begin}; break; }
    }
  }
  const names = attendees.map((id) => staff[id]).join("、");
  const steps = [
    {name:"任务分派", description:"安排「" + topic + "」，参与人 " + names + "，时长 " + duration + " 分钟"},
    {name:"日程核对", description: date + " " + timeText(requested) + " · " + (firstConflict || "人员、请假及会议室检查通过")},
    {name:"选择时段", description:slot ? (firstConflict ? "找到后续可用时段 " : "保留首选时段 ") + slot.date + " " + timeText(slot.begin) : "七天内未找到符合条件的时段，请调整日期或参与人"}
  ];
  if (!slot) return {steps, summary:"暂时没有可预约时段。"};
  const end = slot.begin + duration;
  const summary = slot.date + " " + timeText(slot.begin) + "–" + timeText(end) + " · 会议室 A · " + names;
  return {steps, summary, item:{kind:"meeting", title:"会议 · " + topic, topic, attendees, date: slot.date, begin:slot.begin, end}};
}

function expensePlan(data) {
  const category = data.get("category");
  const policy = expensePolicy(category);
  if (!policy) throw new Error("未加载相应报销制度，请刷新后重试。");
  const {section} = policy;
  const rule = section.rule;
  const referenceText = "《差旅及办公费用报销办法》" + library.version + " · " + section.id;
  const cents = Math.round(Number(data.get("amount")) * 100);
  const qty = Number(data.get("quantity"));
  const limit = rule.limit * qty;
  const excess = Math.max(0, cents - Math.round(limit * 100)) / 100;
  const receipt = data.get("receipt");
  const note = data.get("note").trim();
  const destination = data.get("destination").trim();
  const files = selectedExpenseMaterials(category);
  const tasks = [];
  if (excess) tasks.push("超标准 " + excess.toFixed(2) + " 元，需补充说明");
  const missing = files.filter(material => !material.file).map(material => material.label);
  if (missing.length) tasks.push("本单未上传" + missing.join("、") + "，继续提交将被自动驳回");
  if (!note) tasks.push("公务事由待补充");
  if (data.has("exception")) tasks.push("已标记需要主管确认的特殊情况");
  const verdict = tasks.length ? tasks.join("。") + "。" : "金额在示例标准内，凭证已附，内容待核对。";
  const steps = [
    {name:"填报 Agent",description:"核对" + category + "费用 " + (cents / 100).toFixed(2) + " 元"},
    {name:"制度检索",description:referenceText + " · " + rule.limit + " 元 / " + rule.unit + "；应备" + rule.evidence},
    {name:"计算与复核",description:qty + " " + rule.unit + " × " + rule.limit + " 元，标准合计 " + limit + " 元。已上传 " + (files.length - missing.length) + " 份凭证。"},
    {name:"整理核对项",description:verdict}
  ];
  const facts = [category + " " + (cents / 100).toFixed(2) + " 元", qty + " " + rule.unit, "标准 " + limit + " 元"];
  if (destination) facts.push("出差地点 " + destination);
  if (data.get("invoiceDate")) facts.push("开票日期 " + data.get("invoiceDate"));
  return {steps, files, missing, expense:{
    category, excess, note, receipt, exception:data.has("exception"),
    claimedFields:{cents, quantity:qty, destination, invoiceDate:data.get("invoiceDate") || null},
    policyIds:policy.ids, policyVersion:policy.version,
    materials:files.map(({id, label, file}) => ({id, label, name:file?.name || ""}))
  }, summary:facts.join(" · ") + "\n" + verdict,
    item:{kind:"expense", category, receipt, title:category + "报销 · " + (cents / 100).toFixed(2) + " 元"}};
}

async function runOfficePlan(event) {
  event.preventDefault();
  if (!library && officeMode === "expense") {
    await libraryReady;
    if (!$("office-dialog").open || officeMode !== "expense" || !$("office-form").reportValidity()) return;
  }
  const result = $("office-result");
  result.replaceChildren();
  proposal = null;
  try {
    const data = new FormData($("office-form"));
    proposal = officeMode === "meeting" ? meetingPlan(data) : expensePlan(data);
  } catch (error) {
    result.append(element("p","form-error",error.message));
    return;
  }
  setOfficeTrace(proposal.steps);
  const block = element("section", "plan-result");
  block.append(element("h3", "", officeMode === "meeting" ? "排期结果" : "预检结果"), element("p", "", proposal.summary), stepList(proposal.steps));
  if (proposal.item?.kind === "meeting") {
    const reason = element("textarea");
    reason.id = "office-reason";
    reason.maxLength = 300;
    reason.placeholder = "补充业务目的或特殊情况";
    const label = element("label", "", "申请说明（可选）");
    label.append(reason);
    block.append(label, polishControl(reason, "申请理由"));
  }
  if (proposal.item) {
    const caption = proposal.missing?.length ? "仍要提交（缺少必交材料）" : expenseRevision ? "确认补件并重新提交" : "提交审批";
    block.append(action(caption, "button button-primary", commitOffice));
  }
  result.append(block);
  block.scrollIntoView({block:"nearest"});
}

async function commitOffice(event) {
  if (!proposal?.item || state.role !== "employee") return;
  const current = proposal;
  const button = event.currentTarget;
  button.disabled = true;
  const item = current.item;
  if (item.kind === "expense") {
    await commitExpense(current, button, expenseRevision);
    return;
  }
  if (item.kind === "meeting" && conflict(item.date, item.begin, item.end, item.attendees)) {
    proposal = null;
    $("office-result").replaceChildren(element("p","form-error","时段已被占用，请重新查找。"));
    return;
  }
  const confirmation = "已提交主管审批";
  const steps = [...current.steps, {name:"确认并写入", description:"已写入当前浏览器的办公记录"}];
  const note = $("office-reason")?.value.trim();
  const entry = {...item, owner:person().id, summary:current.summary + (note ? "\n申请说明："+note : ""), steps};
  registerOffice(entry);
  state.officeItems.unshift(entry);
  if (!save()) {
    state.records.shift();
    state.officeItems.shift();
    button.disabled = false;
    toast("申请未能保存，请检查浏览器存储后重试。");
    return;
  }
  chatMessages().push({role:"assistant",text:confirmation + " · " + item.title + "\n" + current.summary,steps});
  setOfficeTrace(steps);
  proposal = null;
  $("office-dialog").close();
  render();
  $("record-filter").value = "all";
  renderRecords();
  location.hash = "records";
  toast(entry.recordId + " 已提交，等待主管审批。");
}

async function commitExpense(current, button, revision) {
  const key = crypto.randomUUID();
  const files = Object.fromEntries(current.files.filter(material => material.file).map(material => [material.id, material.file]));
  const hasFiles = Object.keys(files).length > 0;
  try {
    if (hasFiles) await expenseFileRequest("readwrite", store => store.add(files, key));
  } catch {
    button.disabled = false;
    toast("凭证保存失败，申请尚未提交。请检查浏览器存储后重试。");
    return;
  }
  const cleanup = () => {
    if (hasFiles) expenseFileRequest("readwrite", store => store.delete(key)).catch(() => {});
    button.disabled = false;
  };
  if (proposal !== current || state.role !== "employee" || !$("office-dialog").open) { cleanup(); return; }
  const previous = revision && getRecord(revision.id);
  if (revision && (!previous || !canSupplement(previous) || previous.status !== revision.status || previous.expense.key !== revision.key)) {
    cleanup();
    toast("申请状态已更新，请打开最新记录。");
    return;
  }
  const prior = previous?.expense;
  const expense = {...current.expense, key, version:(prior?.version || (prior ? 1 : 0)) + 1,
    history:[...(prior?.history || [])], priorVersions:[...(prior?.priorVersions || [])],
    reviewDeadline:Date.now() + expenseReviewTimeout};
  if (prior) {
    const {history, priorVersions, ...snapshot} = prior;
    expense.priorVersions.push({...snapshot, version:prior.version || 1, reason:previous.reason});
  }
  expenseAudit(expense, "员工", revision ? "补件并重新提交" : "确认提交", "已保存本次表单和凭证。");
  const steps = [...current.steps, {name:"审批 Agent", description:"已收到员工确认的表单，开始审批"}];
  const note = expense.note;
  const entry = {...current.item, owner:person().id, summary:current.summary + (note ? "\n公务事由：" + note : ""), steps};
  const oldItems = state.officeItems;
  let record;
  let before;
  if (previous) {
    record = previous;
    before = {...record};
    entry.recordId = record.id;
    record.reason = entry.title + "\n" + entry.summary;
    state.officeItems = [entry, ...oldItems.filter(item => item.recordId !== record.id)];
  } else {
    registerOffice(entry);
    record = getRecord(entry.recordId);
    state.officeItems = [entry, ...oldItems];
  }
  Object.assign(record, {expense, status:"checking", comment:""});
  if (!save()) {
    state.officeItems = oldItems;
    if (before) Object.assign(record, before);
    else state.records.shift();
    cleanup();
    return;
  }
  chatMessages().push({role:"assistant", text:record.id + " 已提交审批 Agent。可在「我的申请」查看结果。", steps});
  setOfficeTrace(steps);
  proposal = null;
  $("office-dialog").close();
  $("record-filter").value = "all";
  render();
  location.hash = "records";
  void runExpenseReview(record);
}

async function openExpenseSupplement(record) {
  if (!canSupplement(record)) return;
  const expense = record.expense;
  const files = await expenseFileRequest("readonly", store => store.get(expense.key)).catch(() => null);
  if (getRecord(record.id) !== record || !canSupplement(record) || !$("detail-dialog").open) return;
  $("detail-dialog").close();
  openOffice("expense", "", record, files || {});
  if (expense.materials.some(item => item.name && !files?.[item.id])) toast("部分原图已无法读取，请重新上传。");
}

function initOffice() {
  for (const button of document.querySelectorAll("[data-scene]")) {
    button.addEventListener("click", () => openOffice(button.dataset.scene));
  }
  $("office-form").addEventListener("submit", runOfficePlan);
  $("office-form").addEventListener("input", () => { proposal = null; $("office-result").replaceChildren(); });
}


