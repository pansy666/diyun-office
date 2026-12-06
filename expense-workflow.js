"use strict";

const expenseReviewTimeout = 60000;
let expenseRecoveryTimer;

function expensePolicy(category) {
  const document = library?.documents.find(doc => doc.id === "expense");
  const section = document?.sections.find(article => article.rule?.category === category);
  const delegation = document?.sections.find(article => article.id === "BX-05");
  if (!section || !Number.isSafeInteger(delegation?.approvalLimitCents)) return null;
  const ids = [section.id, "BX-04", delegation.id, category === "住宿" ? "PZ-01" : "PZ-02"];
  const sources = findEvidence(ids.join(" ")).filter(source => ids.includes(source.id));
  if (sources.length !== ids.length) return null;
  return {section, sources, ids, limitCents:delegation.approvalLimitCents, version:library.version};
}

function expenseAudit(expense, actor, action, reason, policyIds = []) {
  (expense.history ||= []).push({
    at:new Date().toISOString(), version:expense.version, actor, action, reason, policyIds,
    policyVersion:expense.policyVersion
  });
}

function expenseStatus(record) {
  const event = record.expense?.history?.at(-1);
  if (event?.actor === "审批 Agent" && record.status === "approved") return "已自动批准";
  if (event?.actor === "审批 Agent" && record.status === "rejected") return "已自动驳回";
  if (record.status === "pending" && event?.action === "申请人工复核") return "待人工复核";
  return statusLabels[record.status];
}

function updateExpenseRecord(record, status, actor, action, reason, policyIds = [], assessment = null) {
  const expense = record.expense;
  const next = {...expense, history:[...(expense.history || [])]};
  if (assessment) next.assessment = assessment;
  delete next.reviewDeadline;
  expenseAudit(next, actor, action, reason, policyIds);
  const old = {expense, status:record.status, comment:record.comment};
  Object.assign(record, {expense:next, status, comment:reason});
  if (!save()) { Object.assign(record, old); return false; }
  return true;
}

function refreshExpenseResult(id) {
  render();
  if ($("detail-dialog").open && $("detail-id").textContent === id) showDetail(id);
}

function finishExpenseReview(id, key, outcome) {
  const record = getRecord(id);
  if (record?.status !== "checking" || record.expense?.key !== key) return;
  const {status = "pending", action = "转主管", reason, ids, assessment} = outcome;
  if (!updateExpenseRecord(record, status, "审批 Agent", action, reason, ids, assessment)) return;
  setOfficeTrace([{name:"审批 Agent · " + action, description:id + " · " + reason}]);
  refreshExpenseResult(id);
  toast(id + " · " + expenseStatus(record));
}

function scheduleExpenseRecovery() {
  clearTimeout(expenseRecoveryTimer);
  const checking = state.records.filter(record => record.status === "checking" && record.expense?.reviewDeadline);
  if (!checking.length) return;
  const delay = Math.min(...checking.map(record => record.expense.reviewDeadline)) - Date.now();
  expenseRecoveryTimer = setTimeout(() => {
    for (const record of checking) {
      if (record.expense.reviewDeadline <= Date.now()) {
        finishExpenseReview(record.id, record.expense.key, {reason:"自动核验超时或因关闭页面中断，请主管核对原件。"});
      }
    }
  }, Math.max(1000, delay));
}

function expenseVerificationIssues(expense, assessment) {
  const {cents, quantity, invoiceDate} = expense.claimedFields;
  const issues = [];
  for (const item of assessment.materials) {
    if (!item.readable || !item.evidence) issues.push(item.label + "的内容或材料类型无法确认");
  }
  const invoice = assessment.materials.find(item => item.id === "invoice")?.fields || {};
  if (!invoice.amount || !invoice.invoiceDate) issues.push("无法确认发票金额或开票日期");
  if (invoice.amount && Math.round(Number(invoice.amount) * 100) !== cents) issues.push("发票金额与申报金额不一致");
  if (invoice.invoiceDate && (invoice.invoiceDate > today || (invoiceDate && invoice.invoiceDate !== invoiceDate))) {
    issues.push("发票日期晚于今天或与申报日期不一致");
  }
  const support = assessment.materials.find(item => item.id === "support")?.fields || {};
  if (expense.category === "住宿") {
    const nights = (Date.parse(support.endDate) - Date.parse(support.startDate)) / 86400000;
    if (Number(support.quantity) !== quantity || nights !== quantity || support.endDate > today) {
      issues.push("住宿清单的晚数或日期无法与申请核对");
    }
  }
  if (expense.category === "市内交通" &&
      (Number(support.quantity) !== quantity || Math.round(Number(support.amount) * 100) !== cents)) {
    issues.push("行程单天数或金额无法与申请核对");
  }
  return issues;
}

async function runExpenseReview(record) {
  const {id, expense} = record;
  const {key, policyIds:ids} = expense;
  const finish = (outcome) => finishExpenseReview(id, key, {ids, ...outcome});
  const policy = expensePolicy(expense.category);
  if (!policy || policy.version !== expense.policyVersion) {
    finish({reason:"本次核验使用的制度版本不可用，请主管确认。"});
    return;
  }
  const missing = expense.materials.filter(item => !item.name).map(item => item.label);
  if (missing.length) {
    finish({status:"rejected", action:"自动驳回", reason:"本单未上传" + missing.join("、") + "。请补齐后重新提交，或申请人工复核。",
      ids:["BX-05", ids.at(-1)]});
    return;
  }
  const exceptions = [];
  if (expense.excess) exceptions.push("超出费用标准 " + expense.excess.toFixed(2) + " 元");
  if (expense.exception) exceptions.push("员工已注明有特殊情况");
  if (!expense.note) exceptions.push("请核实公务事由");
  if (["invoiceOnly", "no"].includes(expense.receipt)) exceptions.push("凭证声明与上传情况有出入");
  if (expense.claimedFields.cents > policy.limitCents) exceptions.push("申请金额超过 " + policy.limitCents / 100 + " 元自动批准额度");
  const model = browserModel;
  if (!model) {
    finish({reason:[...exceptions, "当前页面未连接图片模型，请核对原始凭证"].join("。") + "。"});
    return;
  }
  try {
    const assessment = await inspectExpenseFiles(expense, policy.sources, model);
    const issues = [...exceptions, ...expenseVerificationIssues(expense, assessment)];
    if (issues.length) finish({reason:issues.join("。") + "。", assessment});
    else finish({status:"approved", action:"自动批准", assessment,
      reason:"原始凭证与申报信息核对通过，符合类别标准，申请总额 " + (expense.claimedFields.cents / 100).toFixed(2) + " 元在 " + policy.limitCents / 100 + " 元授权额度内。"});
  } catch (error) {
    finish({reason:[...exceptions, "自动核验未完成，" + (error instanceof SyntaxError ? "模型返回格式不正确" : error.message), "请主管核对原始凭证"].join("。") + "。"});
  }
}

function canSupplement(record) {
  return state.role === "employee" && record.owner === person().id && record.expense &&
    (record.status === "needsMaterials" || (record.status === "rejected" && record.expense.history?.at(-1)?.action === "自动驳回"));
}

function showExpenseHistory(expense) {
  const section = element("section", "advice");
  section.append(element("h3", "", "报销审批记录"));
  const history = expense.history || [];
  if (!history.length) section.append(element("p", "", "历史申请，按人工流程处理。"));
  else section.append(stepList(history.map(entry => ({
    name:"第 " + entry.version + " 版 · " + entry.actor + " · " + entry.action,
    description:[new Date(entry.at).toLocaleString("zh-CN", {timeZone}), entry.reason,
      entry.policyIds.length && (entry.policyVersion || "") + " " + entry.policyIds.join("、")].filter(Boolean).join(" · ")
  }))));
  for (const version of expense.priorVersions || []) {
    const details = element("details", "chat-steps");
    details.append(element("summary", "", "查看第 " + version.version + " 版提交材料"),
      element("p", "", version.reason), expenseReviewPanel({expense:version}, false));
    section.append(details);
  }
  return section;
}
