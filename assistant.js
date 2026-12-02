"use strict";
let policyDocs = [];
let service = {model:false, web:false, memory:false};
function threadKey() {
  const key = "office-thread-" + state.role;
  let id = localStorage.getItem(key);
  if (!id) { id = crypto.randomUUID(); localStorage.setItem(key,id); }
  return id;
}
function registerOffice(item) {
  if (item.recordId) return;
  const next = Math.max(1043,...state.records.map(r=>Number(r.id.split("-")[1]) || 0))+1;
  item.recordId = "OA-" + next;
  state.records.unshift({id:item.recordId, owner:item.owner, name:staff[item.owner], kind:item.kind,
    type:item.kind === "meeting" ? "会议申请" : "报销申请", start:item.date || today,end:item.date || today,
    reason:item.title + "\n" + item.summary,status:"pending",comment:""});
}
function officeAdvice(record) {
  const item = state.officeItems.find(i=>i.recordId === record.id);
  const evidence = item?.steps || [];
  const source = record.kind === "expense" ? evidence.find(s=>s.name === "制度检索") : evidence.find(s=>s.name === "日程核对");
  const note = record.kind === "expense" ? "请核验实际发票及费用事由，再决定是否批准。" : "请确认参会人及调整后的时段，再决定是否批准。";
  recordTrace("suggestion",source ? [source,{name:"复核",description:note}] : [{name:"复核",description:note}]);
  return [record.reason,source?.description,note].filter(Boolean).join("\n");
}
async function api(path, data) {
  const res = await fetch("/api/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),signal:AbortSignal.timeout(45000)});
  if (!res.ok) throw new Error("服务暂时无法完成请求，请检查配置后重试。");
  return res.json();
}
function polishControl(field, purpose, context = {}) {
  const wrap = element("div", "advice");
  const example = element("p");
  const feedback = element("div");
  feedback.setAttribute("aria-live", "polite");
  const review = purpose === "审批意见";
  const material = element("input");
  material.type = "text";
  material.maxLength = 100;
  material.placeholder = context.lodging
    ? "如住宿清单（请按实际缺项填写）" : "填写实际缺少的材料";
  const materialLabel = element("label", "", "缺少的材料");
  materialLabel.append(material);
  materialLabel.hidden = true;

  function refresh() {
    const missing = review && /缺.*(材料|凭证|附件|发票|清单)|补.*(材料|凭证|附件|发票|清单)|材料不全|材料不齐/.test(field.value);
    materialLabel.hidden = !missing;
    if (review && context.lodging) {
      example.textContent = "填写示例（若确实缺住宿清单）：本次报销需要补充住宿清单，请补齐后重新提交。";
    } else if (context.category?.() === "事假") {
      example.textContent = "填写示例：周五家里有事，要请一天，工作已交接给小李。请替换为实际时间和交接情况。";
    } else {
      example.textContent = review ? "写下具体原因和员工下一步需要做什么。" : "写下实际事由，可补充日期和交接安排。";
    }
  }
  field.addEventListener("input", refresh, {signal: context.signal});
  context.watch?.addEventListener("change", refresh, {signal: context.signal});
  refresh();

  const btn = action(service.model ? "AI 起草" : "生成模板草稿", "button button-secondary", async () => {
    const original = field.value.trim();
    const missingMaterial = materialLabel.hidden ? "" : material.value.trim();
    const category = context.category?.() || (context.expense ? "报销" : "");
    if (!original) { feedback.textContent = "请先写下实际事由或具体审批原因。"; return; }
    if (!materialLabel.hidden && !missingMaterial) {
      feedback.textContent = "请填写实际缺少的材料，草稿才会写明要补什么。";
      material.focus();
      return;
    }
    const stale = () => field.value.trim() !== original ||
      (materialLabel.hidden ? "" : material.value.trim()) !== missingMaterial ||
      (context.category?.() || (context.expense ? "报销" : "")) !== category;
    btn.disabled = true;
    feedback.textContent = "正在生成草稿…";
    try {
      const sentence = original.replace(/[。！!]+$/, "");
      const prior = /^(缺材料|缺少材料|材料不齐|材料不全|缺凭证|缺少凭证)$/.test(sentence) ? "" : sentence + "。";
      const draft = service.model
        ? (await api("polish", {text: original, purpose, category, missing_material: missingMaterial})).answer
        : missingMaterial
          ? prior + (context.expense ? "本次报销" : "本次申请") + "需要补充" + missingMaterial + "，请补齐后重新提交。"
          : (review ? "" : "申请事由：") + original.replace(/[。！!]+$/, "") + "。";
      feedback.replaceChildren(element("p", "", draft), action("采用草稿", "button button-secondary", () => {
        if (stale()) { feedback.textContent = "填写内容有变化，请重新生成草稿。"; return; }
        if (draft.length > field.maxLength) { feedback.textContent = "草稿超过字数限制，请缩短原文后重试。"; return; }
        field.value = draft;
        refresh();
        feedback.replaceChildren();
      }));
    } catch (error) {
      feedback.textContent = error.message;
    } finally {
      btn.disabled = false;
    }
  });
  wrap.append(example, materialLabel, btn, feedback);
  return wrap;
}
function knowledgeLog() {
  state.knowledge ||= {};
  return state.knowledge[state.role] ||= [];
}
function showKnowledge() {
  const list=$("knowledge-history");list.replaceChildren();
  for(const turn of knowledgeLog().slice(-4)){
    const row=element("article","activity-row");
    row.append(element("strong","",turn.q),element("p","",turn.a));
    for(const s of turn.sources || []) {
      if(!/^https?:\/\//i.test(s.url || ""))continue;
      const link=element("a","subtle-link",s.title || s.url);link.href=s.url;link.target="_blank";link.rel="noopener noreferrer";row.append(link);
    }
    list.append(row);
  }
  $("knowledge-mode").textContent=service.model ? "模型根据检索资料作答 · " + (service.memory ? "Redis 会话记忆" : "浏览器会话记忆") : ("示例制度检索 · " + (service.memory ? "Redis 会话记忆" : "浏览器会话记忆"));
}
async function knowledgeAsk(event) {
  event.preventDefault();
  const q=$("knowledge-question").value.trim(), mode=$("knowledge-source").value, log=knowledgeLog();
  if(!q)return;
  const out=$("knowledge-status"),button=event.submitter;button.disabled=true;out.textContent="正在查询…";
  try {
    let a, sources=[],topic="";
    if(mode==="web" && !service.web){out.textContent="当前站点未连接 Tavily。可在自托管服务端配置 TAVILY_API_KEY 启用实时检索。";return;}
    if(service.backend || mode==="web"){
      const result=await api("ask",{text:q,session:threadKey(),web:mode==="web",context:log.slice(-2).map(t=>t.q+" "+t.a).join("\n").slice(-1800)});
      a=result.answer;sources=result.sources || [];
    } else {
      let hits=policyDocs.filter(d=>d[1].split(" ").some(k=>q.includes(k)));
      const prior=log.at(-1)?.topic;
      if(prior && /那|它|材料|发票|多少|凭证|超/.test(q) && !hits.some(d=>d[0]!=="费用例外")){
        const previous=policyDocs.find(d=>d[0]===prior);
        if(previous&&!hits.includes(previous))hits.unshift(previous);
      }
      topic=hits[0]?.[0] || "";
      a=hits.length ? hits.map(d=>"《"+d[0]+"》 "+d[2]).join("\n") : "当前示例制度缺少相关依据。可询问住宿、餐费、交通、会议或请假。";
    }
    log.push({q,a,sources,topic});if(log.length>20)log.shift();save();showKnowledge();$("knowledge-question").value="";out.textContent="";
  } catch(e){out.textContent=e.message;}finally{button.disabled=false;}
}
function initAssistant(){
  state.knowledge=previous.knowledge || {};
  fetch("./policies.json").then(r=>r.json()).then(d=>{policyDocs=d;}).catch(()=>{});
  if(["localhost","127.0.0.1","::1"].includes(location.hostname)){
    fetch("/api/status").then(r=>r.json()).then(d=>{service=d;}).catch(()=>{});
  }
  $("ask-policy").onclick=()=>{showKnowledge();$("knowledge-status").textContent="";$("knowledge-dialog").showModal();};
  $("knowledge-form").onsubmit=knowledgeAsk;
}


