// Unified business event engine. Every simulated operation goes through applyAction,
// which updates all related entities and appends an audit log entry.
import { AGENT_ID, OWNERS, seedData, stageFields, DEMO_CLIENT, type DemoState } from "./mock/seed";
import type {
  AgentKind, AgentTask, AuditLog, BillingParams, Channel, ComplianceRule, Conversation, Customer, Experiment,
  ConsentChannel, Integration, KnowledgeItem, KycBlocker, LifecycleEvent, LifecycleStage, OpsRecord, Strategy, TagDef, TemplateKind,
} from "./mock/types";
import { inferKycBlocker, kycBlockerOf, kycStrategyFor } from "./kyc";
import { REJECT_TEXT, USER_REPLIES } from "./kyc-content";
import { computeBilling } from "./billing";

export const ACTOR = "Growth Lead (Demo)";

type Ev =
  // user
  | { type: "createUser"; region: string; nickname?: string }
  | { type: "updateUser"; customerId: string; patch: Partial<Pick<Customer, "maskedName" | "region" | "level" | "tags" | "owner">> }
  | { type: "setStage"; customerId: string; stage: LifecycleStage }
  | { type: "passKyc"; customerId: string }
  | { type: "rejectKyc"; customerId: string; reason?: Customer["kycRejectReason"] }
  | { type: "resubmitKyc"; customerId: string }
  | { type: "deposit"; customerId: string }
  | { type: "firstTrade"; customerId: string }
  | { type: "goDormant"; customerId: string }
  | { type: "reactivate"; customerId: string }
  | { type: "submitKyc"; customerId: string }
  | { type: "setConsent"; customerId: string; channel: ConsentChannel; granted: boolean }
  | { type: "addTag"; customerIds: string[]; tagId: string }
  | { type: "removeTag"; customerIds: string[]; tagId: string }
  | { type: "upsertTagDef"; tag: Pick<TagDef, "zh" | "en" | "color"> & { id?: string } }
  | { type: "deleteTagDef"; id: string }
  | { type: "assignOwner"; customerIds: string[]; owner: string }
  | { type: "addOpsNote"; customerId: string; text: string }
  | { type: "takeOver"; customerId: string }
  | { type: "markHandled"; customerId: string }
  | { type: "agentGuide"; customerId: string; channel: Channel }
  // agent / task
  | { type: "setAgentStatus"; agentId: string; status: "running" | "paused" }
  | { type: "updateAgentConfig"; agentId: string; config: Partial<DemoState["agents"][number]["config"]> }
  | { type: "createTask"; customerId: string; agent: AgentKind; channel: Channel }
  | { type: "runTask"; taskId: string }
  | { type: "completeTask"; taskId: string }
  | { type: "failTask"; taskId: string; reason?: AgentTask["failReason"] }
  | { type: "handoffTask"; taskId: string }
  | { type: "cancelTask"; taskId: string }
  // conversation
  | { type: "createConversation"; customerId: string; agentId: string; channel: Channel; taskId?: string }
  | { type: "agentMessage"; conversationId: string; text: string }
  | { type: "userReply"; conversationId: string; text: string }
  | { type: "userIntent"; conversationId: string; intent: NonNullable<Conversation["intent"]>; level: Conversation["intentLevel"] }
  | { type: "detectBlocker"; conversationId: string; blocker: NonNullable<Conversation["detectedBlocker"]> }
  | { type: "conversationHandoff"; conversationId: string }
  // strategy
  | { type: "upsertStrategy"; strategy: Strategy }
  | { type: "toggleStrategy"; id: string }
  | { type: "duplicateStrategy"; id: string }
  // channel
  | { type: "connectChannel"; channel: Channel; connected: boolean }
  | { type: "sendMessage"; channel: Channel; outcome: "success" | "failed" }
  | { type: "revokeChannelAuth"; channel: Channel }
  | { type: "rateLimitChannel"; channel: Channel }
  // experiment
  | { type: "createExperiment"; name: string; goal: Experiment["goal"]; holdoutPct: number; expType: Experiment["type"] }
  | { type: "assignUsers"; experimentId: string; count: number }
  | { type: "simulateExposure"; experimentId: string; count: number }
  | { type: "simulateConversion"; experimentId: string; group: "treatment" | "control"; count: number }
  | { type: "setExperimentStatus"; experimentId: string; status: Experiment["status"] }
  | { type: "generateReport"; experimentId: string }
  // compliance
  | { type: "upsertRule"; rule: ComplianceRule }
  | { type: "toggleRule"; id: string }
  | { type: "testContent"; text: string; taskId?: string; customerId?: string }
  | { type: "reviewBlock"; id: string; decision: "approved" | "rejected" }
  // billing
  | { type: "updateBillingParams"; params: Partial<BillingParams> }
  | { type: "simulateCap" }
  | { type: "generateBill"; period: string; incrementalKyc: number }
  | { type: "reconcileBill"; id: string; matched: boolean }
  | { type: "confirmBill"; id: string }
  // integration
  | { type: "upsertIntegration"; integration: Omit<Integration, "errors" | "syncLogs"> & Partial<Pick<Integration, "errors" | "syncLogs">> }
  | { type: "editMapping"; id: string; fieldMapping: Integration["fieldMapping"] }
  | { type: "syncIntegration"; id: string; ok: boolean }
  | { type: "setMasking"; id: string; masking: "on" | "off" }
  // KYC agent
  | { type: "kycIdentify"; customerIds: string[] }
  | { type: "setKycBlocker"; customerId: string; blocker: KycBlocker }
  | { type: "kycGuide"; customerIds: string[]; channel: Channel; template?: TemplateKind }
  | { type: "kycSend"; conversationId: string; template: TemplateKind }
  | { type: "kycUserReply"; conversationId: string; reply: keyof typeof USER_REPLIES }
  | { type: "kycUserSubmit"; conversationId: string }
  | { type: "kycUserDecline"; conversationId: string }
  | { type: "kycHandoff"; customerId: string }
  | { type: "closeConversation"; conversationId: string }
  | { type: "pauseTasks"; taskIds: string[]; paused: boolean }
  | { type: "deleteStrategy"; id: string }
  | { type: "upsertKnowledge"; item: Pick<KnowledgeItem, "title" | "category" | "scenario" | "body" | "lang" | "status"> & { id?: string } }
  | { type: "deleteKnowledge"; id: string }
  | { type: "toggleKnowledge"; id: string }
  | { type: "upsertTemplate"; id: TemplateKind; zh: string; en: string }
  // existing
  | { type: "resolveIssue"; id: string };

export type EngineAction = Ev & { at?: string };
export type Action = EngineAction | { type: "hydrate"; state: DemoState } | { type: "reset" };

const MODULE = {
  user: "/customers", agent: "/decisions", conv: "/channels", strategy: "/kyc-agent", channel: "/channels",
  exp: "/experiments", rule: "/compliance", bill: "/billing", int: "/integrations", issue: "/",
} as const;
const KYC_ACTIONS = ["setKycBlocker", "pauseTasks", "deleteStrategy", "upsertKnowledge", "deleteKnowledge", "toggleKnowledge", "upsertTemplate"];
const moduleOf = (t: Ev["type"]): string => {
  if (t.startsWith("kyc") || KYC_ACTIONS.includes(t)) return "/kyc-agent";
  if (t === "closeConversation") return MODULE.conv;
  if (["createUser", "updateUser", "setStage", "passKyc", "rejectKyc", "resubmitKyc", "deposit", "firstTrade", "goDormant", "reactivate",
    "submitKyc", "setConsent", "addTag", "removeTag", "upsertTagDef", "deleteTagDef", "assignOwner", "addOpsNote", "takeOver", "markHandled", "agentGuide"].includes(t)) return MODULE.user;
  if (t.includes("Agent") || t.endsWith("Task")) return MODULE.agent;
  if (t.includes("Strategy")) return MODULE.strategy;
  if (["createConversation", "agentMessage", "userReply", "userIntent", "detectBlocker", "conversationHandoff"].includes(t)) return MODULE.conv;
  if (t.includes("Channel") || t === "sendMessage") return MODULE.channel;
  if (t.includes("Experiment") || ["assignUsers", "simulateExposure", "simulateConversion", "generateReport"].includes(t)) return MODULE.exp;
  if (t.includes("Rule") || t === "testContent" || t === "reviewBlock") return MODULE.rule;
  if (t.includes("Bill") || t === "simulateCap") return MODULE.bill;
  if (t.includes("ntegration") || t === "editMapping" || t === "setMasking") return MODULE.int;
  return MODULE.issue;
};

type Ctx = { s: DemoState; at: string; log: Omit<AuditLog, "id" | "at" | "actor" | "action" | "module"> | null };

function nextId(c: Ctx, prefix: string, pad = 5) {
  c.s = { ...c.s, seq: c.s.seq + 1 };
  return `${prefix}${String(c.s.seq).padStart(pad, "0")}`;
}

function patchCustomer(c: Ctx, id: string, fn: (u: Customer) => Customer | null) {
  let before: Customer | undefined; let after: Customer | undefined;
  c.s = { ...c.s, customers: c.s.customers.map((u) => {
    if (u.id !== id) return u;
    const n = fn(u);
    if (!n) return u;
    before = u; after = n; return n;
  }) };
  return before && after ? { before, after } : null;
}

const ev = (u: Customer, at: string, type: LifecycleEvent["type"], note: string = type): LifecycleEvent =>
  ({ id: `${u.id}-${type}-${at}-${u.timeline.length}`, at, type, note });

function toStage(u: Customer, stage: LifecycleStage, at: string, type: LifecycleEvent["type"]): Customer {
  const f = stageFields(stage);
  return {
    ...u, stage, kycStatus: f.kycStatus, depositStatus: f.depositStatus, firstDepositDone: f.firstDepositDone, firstTradeDone: f.firstTradeDone,
    ...(stage === "kyc_rejected" ? {} : { kycRejectReason: undefined }),
    timeline: [...u.timeline, ev(u, at, type)],
  } as Customer;
}

/** Finish this customer's open tasks for one agent as converted, and update agent counters. */
function convertTasks(c: Ctx, customerId: string, agent: AgentKind) {
  let n = 0;
  c.s = { ...c.s, tasks: c.s.tasks.map((t) => {
    if (t.customerId !== customerId || t.agent !== agent || t.status === "cancelled" || t.result === "converted") return t;
    n++;
    return { ...t, status: "completed", result: "converted", executedAt: t.executedAt ?? c.at };
  }) };
  if (n) c.s = { ...c.s, agents: c.s.agents.map((a) => (a.id === AGENT_ID[agent] ? { ...a, successes: a.successes + n, lastRunAt: c.at } : a)) };
}

function lifecycle(c: Ctx, customerId: string, allowed: LifecycleStage[], stage: LifecycleStage, type: LifecycleEvent["type"], extra?: (u: Customer) => Partial<Customer>) {
  const r = patchCustomer(c, customerId, (u) => (allowed.includes(u.stage) ? { ...toStage(u, stage, c.at, type), ...(extra?.(u) ?? {}) } : null));
  if (!r) { c.log = { result: "failed", customerId, detail: `invalid_from_stage` }; return false; }
  c.log = { result: "success", customerId, before: r.before.stage, after: stage, detail: type };
  return true;
}

function patchTask(c: Ctx, taskId: string, allowed: AgentTask["status"][], fn: (t: AgentTask) => AgentTask) {
  const t = c.s.tasks.find((x) => x.id === taskId);
  if (!t || !allowed.includes(t.status)) { c.log = { result: "failed", taskId, detail: "invalid_task_status" }; return null; }
  const n = fn(t);
  c.s = { ...c.s, tasks: c.s.tasks.map((x) => (x.id === taskId ? n : x)) };
  c.log = { result: "success", taskId, customerId: t.customerId, before: t.status, after: n.status, detail: t.title };
  return { before: t, after: n };
}

function bumpAgent(c: Ctx, agentId: string, k: "runs" | "successes" | "failures" | "handoffs") {
  c.s = { ...c.s, agents: c.s.agents.map((a) => (a.id === agentId ? { ...a, [k]: a[k] + 1, lastRunAt: c.at } : a)) };
}

function bumpChannel(c: Ctx, ch: Channel, ok: boolean) {
  c.s = { ...c.s, channels: c.s.channels.map((x) => (x.id === ch ? { ...x, sent: x.sent + 1, sentToday: x.sentToday + 1, [ok ? "succeeded" : "failed"]: x[ok ? "succeeded" : "failed"] + 1, lastRunAt: c.at } : x)) };
}

function patchConv(c: Ctx, id: string, fn: (v: Conversation) => Conversation) {
  const v = c.s.conversations.find((x) => x.id === id);
  if (!v) { c.log = { result: "failed", detail: "conversation_not_found" }; return null; }
  const n = { ...fn(v), updatedAt: c.at };
  c.s = { ...c.s, conversations: c.s.conversations.map((x) => (x.id === id ? n : x)) };
  c.log = { result: "success", customerId: v.customerId, ...(v.taskId ? { taskId: v.taskId } : {}), before: v.status, after: n.status, detail: id };
  return n;
}

function patchExp(c: Ctx, id: string, fn: (e: Experiment) => Experiment | null) {
  const e = c.s.experiments.find((x) => x.id === id);
  const n = e ? fn(e) : null;
  if (!e || !n) { c.log = { result: "failed", detail: `${id}:not_allowed` }; return; }
  c.s = { ...c.s, experiments: c.s.experiments.map((x) => (x.id === id ? n : x)) };
  c.log = { result: "success", before: e.status, after: n.status, detail: id };
}

/** Content check against enabled content-like rules. Pure, also used by rule testing UI. */
export function checkContent(rules: ComplianceRule[], text: string) {
  const kinds: ComplianceRule["kind"][] = ["content", "investment_advice", "return_promise"];
  return rules.filter((r) => r.enabled && kinds.includes(r.kind) && (r.pattern ?? "").split(",").map((p) => p.trim()).filter(Boolean).some((p) => text.toLowerCase().includes(p.toLowerCase())));
}

function step(c: Ctx, a: Ev) {
  const s = c.s;
  switch (a.type) {
    // ---------- users ----------
    case "createUser": {
      const id = nextId(c, "U9", 5);
      const u: Customer = {
        id, maskedName: a.nickname?.trim() || `N***${id.slice(-2)}`, maskedEmail: `n***@demo.mail`, region: a.region, registeredAt: c.at,
        level: "VIP0", stage: "registered_no_kyc", ...(() => { const f = stageFields("registered_no_kyc"); return { kycStatus: f.kycStatus, depositStatus: f.depositStatus, firstDepositDone: false, firstTradeDone: false }; })(),
        lastLoginAt: c.at, tradeCount: 0, tradeSymbols: [], holdings: [], experimentGroup: s.customers.length % 5 === 0 ? "control" : "treatment",
        imAuthorized: false, consent: { in_app: true, email: true, im: false },
        consentLog: [{ channel: "in_app", granted: true, at: c.at }, { channel: "email", granted: true, at: c.at }],
        tags: [], ops: { status: "none", history: [] }, agentFollowUp: "none", owner: OWNERS[s.customers.length % OWNERS.length] ?? "Ops-Amy",
        kycCohort: true, timeline: [{ id: `${id}-e0`, at: c.at, type: "register", note: "register" }],
      };
      c.s = { ...c.s, customers: [u, ...c.s.customers] };
      c.log = { result: "success", customerId: id, after: u.stage, detail: `${u.maskedName} · ${u.region}` };
      return;
    }
    case "updateUser": {
      const r = patchCustomer(c, a.customerId, (u) => ({ ...u, ...a.patch, timeline: [...u.timeline, ev(u, c.at, "profile_edit")] }));
      c.log = r ? { result: "success", customerId: a.customerId, detail: Object.keys(a.patch).join(",") } : { result: "failed", detail: "not_found" };
      return;
    }
    case "setStage": {
      const r = patchCustomer(c, a.customerId, (u) => toStage(u, a.stage, c.at, "profile_edit"));
      c.log = r ? { result: "success", customerId: a.customerId, before: r.before.stage, after: a.stage, detail: "manual_stage" } : { result: "failed", detail: "not_found" };
      return;
    }
    case "passKyc":
      if (lifecycle(c, a.customerId, ["registered_no_kyc", "kyc_rejected"], "kyc_passed_no_deposit", "kyc_pass", () => ({ agentFollowUp: "done" }))) {
        const log = c.log;
        convertTasks(c, a.customerId, "kyc");
        const tpl = takeTemplate(c, "complete");
        c.s = { ...c.s, conversations: c.s.conversations.map((v) => (v.customerId === a.customerId && v.agentId === AGENT_ID.kyc && v.status !== "closed"
          ? { ...v, status: "closed", updatedAt: c.at, messages: [...v.messages, { id: `${v.id}-m${v.messages.length + 1}`, from: "agent", text: tpl.zh, textEn: tpl.en, at: c.at, status: "delivered", source: "tpl:complete" }] } : v)) };
        c.log = log;
      }
      return;
    case "rejectKyc":
      lifecycle(c, a.customerId, ["registered_no_kyc"], "kyc_rejected", "kyc_reject", () => ({ kycRejectReason: a.reason ?? "blurry_document" }));
      return;
    case "resubmitKyc": {
      const r = patchCustomer(c, a.customerId, (u) => (u.stage === "kyc_rejected" ? { ...u, kycStatus: "pending_review", timeline: [...u.timeline, ev(u, c.at, "kyc_resubmit")] } : null));
      c.log = r ? { result: "success", customerId: a.customerId, before: "rejected", after: "pending_review", detail: "kyc_resubmit" } : { result: "failed", customerId: a.customerId, detail: "invalid_from_stage" };
      return;
    }
    case "deposit":
      if (lifecycle(c, a.customerId, ["kyc_passed_no_deposit"], "deposited_no_trade", "deposit", (u) => ({ holdings: [{ asset: "USDT", pct: 100 }], level: u.level }))) convertTasks(c, a.customerId, "deposit");
      return;
    case "firstTrade":
      lifecycle(c, a.customerId, ["deposited_no_trade"], "active", "trade", (u) => ({ tradeCount: u.tradeCount + 1, lastTradeAt: c.at, tradeSymbols: u.tradeSymbols.length ? u.tradeSymbols : ["BTC/USDT"] }));
      return;
    case "goDormant":
      lifecycle(c, a.customerId, ["active", "deposited_no_trade"], "dormant", "dormant");
      return;
    case "reactivate":
      if (lifecycle(c, a.customerId, ["dormant"], "active", "reactivate", () => ({ lastLoginAt: c.at }))) convertTasks(c, a.customerId, "reactivation");
      return;

    case "submitKyc": {
      const r = patchCustomer(c, a.customerId, (u) => (u.stage === "registered_no_kyc" && u.kycStatus === "not_submitted" ? {
        ...u, kycStatus: "pending_review",
        timeline: [...u.timeline, ...(u.timeline.some((e) => e.type === "kyc_enter") ? [] : [ev(u, c.at, "kyc_enter")]), { ...ev(u, c.at, "kyc_submit"), id: `${u.id}-kyc_submit-${c.at}-x` }],
      } : null));
      c.log = r ? { result: "success", customerId: a.customerId, before: "not_submitted", after: "pending_review", detail: "kyc_submit" } : { result: "failed", customerId: a.customerId, detail: "invalid_from_stage" };
      return;
    }
    case "setConsent": {
      const r = patchCustomer(c, a.customerId, (u) => (u.consent[a.channel] === a.granted || a.channel === "in_app" ? null : {
        ...u, consent: { ...u.consent, [a.channel]: a.granted }, ...(a.channel === "im" ? { imAuthorized: a.granted } : {}),
        consentLog: [...u.consentLog, { channel: a.channel, granted: a.granted, at: c.at }],
        timeline: [...u.timeline, ev(u, c.at, "consent_change", `${a.channel}:${a.granted ? "on" : "off"}`)],
      }));
      c.log = r ? { result: "success", customerId: a.customerId, before: `${a.channel}:${!a.granted}`, after: `${a.channel}:${a.granted}`, detail: a.granted ? "grant" : "revoke" }
        : { result: "failed", customerId: a.customerId, detail: "consent_unchanged" };
      return;
    }
    case "addTag":
    case "removeTag": {
      const def = s.tagDefs.find((x) => x.id === a.tagId);
      if (!def || def.auto) { c.log = { result: "failed", detail: `${a.tagId}: ${def ? "auto_tag" : "not_found"}` }; return; }
      const ids = new Set(a.customerIds);
      let n = 0;
      c.s = { ...c.s, customers: c.s.customers.map((u) => {
        if (!ids.has(u.id)) return u;
        const has = u.tags.includes(a.tagId);
        if (a.type === "addTag" ? has : !has) return u;
        n++;
        return { ...u, tags: a.type === "addTag" ? [...u.tags, a.tagId] : u.tags.filter((x) => x !== a.tagId) };
      }) };
      c.log = { result: n ? "success" : "failed", ...(a.customerIds.length === 1 ? { customerId: a.customerIds[0] } : {}), after: `${a.tagId} × ${n}`, detail: def.zh };
      return;
    }
    case "upsertTagDef": {
      const exists = a.tag.id ? s.tagDefs.find((x) => x.id === a.tag.id) : undefined;
      if (!a.tag.zh.trim()) { c.log = { result: "failed", detail: "empty_name" }; return; }
      const tag: TagDef = exists ? { ...exists, zh: a.tag.zh, en: a.tag.en || a.tag.zh, color: a.tag.color } : { id: nextId(c, "TAG-", 3), zh: a.tag.zh, en: a.tag.en || a.tag.zh, color: a.tag.color, auto: false, preset: false };
      c.s = { ...c.s, tagDefs: exists ? c.s.tagDefs.map((x) => (x.id === tag.id ? tag : x)) : [...c.s.tagDefs, tag] };
      c.log = { result: "success", ...(exists ? { before: exists.zh } : {}), after: tag.zh, detail: `${tag.id} ${exists ? "updated" : "created"}` };
      return;
    }
    case "deleteTagDef": {
      const def = s.tagDefs.find((x) => x.id === a.id);
      if (!def || def.auto) { c.log = { result: "failed", detail: `${a.id}: ${def ? "auto_tag" : "not_found"}` }; return; }
      const n = s.customers.filter((u) => u.tags.includes(a.id)).length;
      c.s = { ...s, tagDefs: s.tagDefs.filter((x) => x.id !== a.id), customers: s.customers.map((u) => (u.tags.includes(a.id) ? { ...u, tags: u.tags.filter((x) => x !== a.id) } : u)) };
      c.log = { result: "success", before: def.zh, detail: `${a.id} · ${n} users untagged` };
      return;
    }
    case "assignOwner": {
      const ids = new Set(a.customerIds);
      let before = "";
      c.s = { ...s, customers: s.customers.map((u) => {
        if (!ids.has(u.id) || u.owner === a.owner) return u;
        before = u.owner;
        return { ...u, owner: a.owner, ops: { ...u.ops, history: [...u.ops.history, ops(u.id, c.at, "assign", a.owner, `${u.owner} → ${a.owner}`)] } };
      }) };
      c.log = { result: "success", ...(a.customerIds.length === 1 ? { customerId: a.customerIds[0], before } : {}), after: a.owner, detail: `${a.customerIds.length} users` };
      return;
    }
    case "addOpsNote": {
      if (!a.text.trim()) { c.log = { result: "failed", customerId: a.customerId, detail: "empty_note" }; return; }
      const r = patchCustomer(c, a.customerId, (u) => ({ ...u, ops: { ...u.ops, history: [...u.ops.history, ops(u.id, c.at, "note", u.owner, a.text.trim())] },
        timeline: [...u.timeline, ev(u, c.at, "ops_note", a.text.trim())] }));
      c.log = r ? { result: "success", customerId: a.customerId, detail: a.text.trim() } : { result: "failed", detail: "not_found" };
      return;
    }
    case "takeOver": {
      const r = patchCustomer(c, a.customerId, (u) => (u.ops.status === "taken" ? null : {
        ...u, agentFollowUp: "handoff", ops: { status: "taken", history: [...u.ops.history, ops(u.id, c.at, "take_over", u.owner, "manual_takeover")] },
        timeline: [...u.timeline, ev(u, c.at, "handoff", u.owner)],
      }));
      if (!r) { c.log = { result: "failed", customerId: a.customerId, detail: "already_taken" }; return; }
      let n = 0;
      c.s = { ...c.s, tasks: c.s.tasks.map((t) => {
        if (t.customerId !== a.customerId || !["queued", "running", "failed", "blocked"].includes(t.status)) return t;
        n++; return { ...t, status: "handoff", handoff: true };
      }), conversations: c.s.conversations.map((v) => (v.customerId === a.customerId && v.status !== "closed" ? { ...v, status: "handoff", needsHandoff: true } : v)) };
      c.log = { result: "success", customerId: a.customerId, before: r.before.ops.status, after: "taken", detail: `${r.after.owner} · ${n} tasks` };
      return;
    }
    case "markHandled": {
      const r = patchCustomer(c, a.customerId, (u) => (u.ops.status === "done" ? null : {
        ...u, agentFollowUp: u.agentFollowUp === "none" ? "none" : "done", tags: u.tags.filter((x) => x !== "needs_review"),
        ops: { status: "done", history: [...u.ops.history, ops(u.id, c.at, "handled", u.owner, "handled")] },
      }));
      if (r) c.s = { ...c.s, tasks: c.s.tasks.map((t) => (t.customerId === a.customerId && t.status === "handoff" ? { ...t, status: "completed", result: t.result ?? "delivered", executedAt: c.at } : t)) };
      c.log = r ? { result: "success", customerId: a.customerId, before: r.before.ops.status, after: "done", detail: r.after.owner } : { result: "failed", customerId: a.customerId, detail: "already_done" };
      return;
    }
    case "agentGuide": {
      const u = s.customers.find((x) => x.id === a.customerId);
      if (!u) { c.log = { result: "failed", detail: "not_found" }; return; }
      const agent: AgentKind = u.stage === "dormant" ? "reactivation" : u.stage === "kyc_passed_no_deposit" || u.stage === "deposited_no_trade" ? "deposit" : "kyc";
      step(c, { type: "createTask", customerId: u.id, agent, channel: a.channel });
      if (c.log?.result !== "success" || !c.log.taskId) return;
      const taskId = c.log.taskId;
      const text = GUIDE[u.stage === "kyc_rejected" ? (u.kycRejectReason ?? "blurry_document") : agent] ?? GUIDE["kyc"]!;
      c.s = { ...c.s, tasks: c.s.tasks.map((t) => (t.id === taskId ? { ...t, status: "completed", result: "delivered", executedAt: c.at, content: text } : t)) };
      bumpAgent(c, AGENT_ID[agent], "runs"); bumpAgent(c, AGENT_ID[agent], "successes"); bumpChannel(c, a.channel, true);
      const conv = c.s.conversations.find((v) => v.customerId === u.id && v.channel === a.channel && v.status !== "closed");
      const msg = (v: Conversation) => ({ id: `${v.id}-m${v.messages.length + 1}`, from: "agent" as const, text, at: c.at });
      if (conv) {
        c.s = { ...c.s, conversations: c.s.conversations.map((v) => (v.id === conv.id ? { ...v, taskId, status: "waiting_user", messages: [...v.messages, msg(v)], updatedAt: c.at } : v)) };
      } else {
        const id = nextId(c, "CV", 4);
        const v: Conversation = { id, customerId: u.id, agentId: AGENT_ID[agent], taskId, channel: a.channel, messages: [], intentLevel: "unknown", status: "waiting_user", needsHandoff: false, startedAt: c.at, updatedAt: c.at };
        c.s = { ...c.s, conversations: [{ ...v, messages: [msg(v)] }, ...c.s.conversations] };
      }
      c.log = { result: "success", customerId: u.id, taskId, after: "delivered", detail: `${agent} · ${a.channel}` };
      return;
    }

    // ---------- agents & tasks ----------
    case "setAgentStatus": {
      const ag = s.agents.find((x) => x.id === a.agentId);
      c.s = { ...s, agents: s.agents.map((x) => (x.id === a.agentId ? { ...x, status: a.status } : x)) };
      c.log = { result: ag ? "success" : "failed", before: ag?.status, after: a.status, detail: a.agentId };
      return;
    }
    case "updateAgentConfig": {
      c.s = { ...s, agents: s.agents.map((x) => (x.id === a.agentId ? { ...x, config: { ...x.config, ...a.config }, version: bumpVersion(x.version) } : x)) };
      c.log = { result: "success", detail: `${a.agentId}: ${JSON.stringify(a.config)}` };
      return;
    }
    case "createTask": {
      const u = s.customers.find((x) => x.id === a.customerId);
      const ag = s.agents.find((x) => x.id === AGENT_ID[a.agent]);
      if (!u || !ag) { c.log = { result: "failed", detail: "not_found" }; return; }
      if (ag.status === "paused") { c.log = { result: "blocked", customerId: u.id, detail: "agent_paused" }; return; }
      const id = nextId(c, "T");
      const consentOk = a.channel === "in_app" || a.channel === "sms" ? true : u.consent[a.channel];
      const t: AgentTask = {
        id, customerId: u.id, agentId: ag.id, agent: a.agent, channel: a.channel,
        type: a.agent === "kyc" ? (u.stage === "kyc_rejected" ? "kyc_resubmit" : "kyc_guide") : a.agent === "deposit" ? "deposit_guide" : "reactivation",
        triggerReason: a.agent === "kyc" ? `kyc_${kycBlockerOf(u, new Date(c.at))}` : `blocker_${u.blocker ?? "none"}`, userStage: u.stage,
        strategyId: a.agent === "kyc" ? kycStrategyFor(u, new Date(c.at)) : `ST-${a.agent.toUpperCase()}-${u.blocker ?? "documents"}`,
        content: "Demo 引导内容", status: consentOk ? "queued" : "blocked", createdAt: c.at, handoff: false,
        ...(consentOk ? {} : { failReason: "consent_revoked" as const, result: "blocked" as const }),
        title: `${a.agent}:${u.blocker ?? "none"}`,
      };
      const ruleId = a.channel === "email" ? "R-CONSENT-EMAIL" : "R-CONSENT-IM";
      c.s = { ...c.s, tasks: [t, ...c.s.tasks], customers: c.s.customers.map((x) => {
        if (x.id !== u.id) return x;
        const touch = { ...ev(x, c.at, "agent_touch", a.channel), taskId: id };
        const tl = consentOk ? [touch] : [touch, { ...ev(x, c.at, "compliance_block", ruleId), id: `${touch.id}-b`, taskId: id }];
        return { ...x, agentFollowUp: x.ops.status === "taken" ? x.agentFollowUp : "following", timeline: [...x.timeline, ...tl] };
      }) };
      if (!consentOk) {
        c.s = { ...c.s, rules: c.s.rules.map((r) => (r.id === ruleId ? { ...r, hits: r.hits + 1 } : r)),
          blocks: [{ id: nextId(c, "B", 4), ruleId, taskId: id, customerId: u.id, excerpt: `[${a.channel}] ${t.content}`, at: c.at, review: "none" }, ...c.s.blocks] };
      }
      c.log = { result: consentOk ? "success" : "blocked", customerId: u.id, taskId: id, after: t.status, detail: `${a.agent} · ${a.channel}` };
      return;
    }
    case "runTask": {
      if (s.tasks.find((t) => t.id === a.taskId)?.paused) { c.log = { result: "failed", taskId: a.taskId, detail: "task_paused" }; return; }
      const r = patchTask(c, a.taskId, ["queued", "failed"], (t) => ({ ...t, status: "running" }));
      if (r) bumpAgent(c, r.after.agentId, "runs");
      return;
    }
    case "completeTask": {
      const r = patchTask(c, a.taskId, ["queued", "running"], (t) => ({ ...t, status: "completed", result: "delivered", executedAt: c.at }));
      if (r) { bumpAgent(c, r.after.agentId, "successes"); bumpChannel(c, r.after.channel, true); }
      return;
    }
    case "failTask": {
      const r = patchTask(c, a.taskId, ["queued", "running"], (t) => ({ ...t, status: "failed", failReason: a.reason ?? "channel_error", executedAt: c.at }));
      if (r) { bumpAgent(c, r.after.agentId, "failures"); bumpChannel(c, r.after.channel, false); }
      return;
    }
    case "handoffTask": {
      const r = patchTask(c, a.taskId, ["queued", "running", "failed", "blocked"], (t) => ({ ...t, status: "handoff", handoff: true }));
      if (r) {
        bumpAgent(c, r.after.agentId, "handoffs");
        patchCustomer(c, r.after.customerId, (u) => ({ ...u, agentFollowUp: "handoff", ops: pendingOps(u, c.at), timeline: [...u.timeline, ev(u, c.at, "handoff")] }));
      }
      return;
    }
    case "cancelTask":
      patchTask(c, a.taskId, ["queued", "running", "handoff", "blocked"], (t) => ({ ...t, status: "cancelled" }));
      return;

    // ---------- conversations ----------
    case "createConversation": {
      const id = nextId(c, "CV", 4);
      const v: Conversation = { id, customerId: a.customerId, agentId: a.agentId, ...(a.taskId ? { taskId: a.taskId } : {}), channel: a.channel, messages: [], intentLevel: "unknown", status: "open", needsHandoff: false, startedAt: c.at, updatedAt: c.at };
      c.s = { ...c.s, conversations: [v, ...c.s.conversations] };
      c.log = { result: "success", customerId: a.customerId, after: "open", detail: id };
      return;
    }
    case "agentMessage": {
      const hit = checkContent(s.rules, a.text);
      if (hit.length) {
        const v = s.conversations.find((x) => x.id === a.conversationId);
        c.s = { ...c.s, rules: c.s.rules.map((r) => (hit.some((h) => h.id === r.id) ? { ...r, hits: r.hits + 1 } : r)),
          blocks: [{ id: nextId(c, "B", 4), ruleId: hit[0]!.id, ...(v?.customerId ? { customerId: v.customerId } : {}), excerpt: a.text, at: c.at, review: "pending" }, ...c.s.blocks] };
        c.log = { result: "blocked", ...(v ? { customerId: v.customerId } : {}), detail: `${hit[0]!.id}: ${a.text}` };
        return;
      }
      patchConv(c, a.conversationId, (v) => ({ ...v, status: "waiting_user", messages: [...v.messages, { id: `${v.id}-m${v.messages.length + 1}`, from: v.needsHandoff ? "human" : "agent", text: a.text, at: c.at }] }));
      return;
    }
    case "userReply": {
      const n = patchConv(c, a.conversationId, (v) => ({ ...v, status: v.status === "handoff" ? "handoff" : "open", messages: [...v.messages, { id: `${v.id}-m${v.messages.length + 1}`, from: "user", text: a.text, at: c.at }] }));
      if (n) patchCustomer(c, n.customerId, (u) => ({ ...u, timeline: [...u.timeline, ev(u, c.at, "reply", n.channel)] }));
      return;
    }
    case "userIntent":
      patchConv(c, a.conversationId, (v) => ({ ...v, intent: a.intent, intentLevel: a.level }));
      return;
    case "detectBlocker": {
      const n = patchConv(c, a.conversationId, (v) => ({ ...v, detectedBlocker: a.blocker, needsHandoff: a.blocker === "complex" || v.needsHandoff }));
      if (n) patchCustomer(c, n.customerId, (u) => ({ ...u, blocker: a.blocker }));
      return;
    }
    case "conversationHandoff": {
      const n = patchConv(c, a.conversationId, (v) => ({ ...v, status: "handoff", needsHandoff: true }));
      if (n?.taskId) {
        const t = c.s.tasks.find((x) => x.id === n.taskId);
        if (t && ["queued", "running", "failed", "blocked"].includes(t.status)) {
          c.s = { ...c.s, tasks: c.s.tasks.map((x) => (x.id === t.id ? { ...x, status: "handoff", handoff: true } : x)) };
          bumpAgent(c, t.agentId, "handoffs");
        }
      }
      if (n) patchCustomer(c, n.customerId, (u) => ({ ...u, agentFollowUp: "handoff", ops: pendingOps(u, c.at), timeline: [...u.timeline, ev(u, c.at, "handoff")] }));
      return;
    }

    // ---------- strategies ----------
    case "upsertStrategy": {
      if (blockContent(c, `${a.strategy.name} ${a.strategy.content ?? ""} ${a.strategy.action}`)) return;
      const exists = s.strategies.some((x) => x.id === a.strategy.id);
      const st = exists ? a.strategy : { ...a.strategy, id: a.strategy.id || nextId(c, "ST-", 4) };
      c.s = { ...c.s, strategies: exists ? c.s.strategies.map((x) => (x.id === st.id ? st : x)) : [st, ...c.s.strategies] };
      c.log = { result: "success", after: exists ? "updated" : "created", detail: `${st.id} ${st.name}` };
      return;
    }
    case "toggleStrategy": {
      const st = s.strategies.find((x) => x.id === a.id);
      c.s = { ...s, strategies: s.strategies.map((x) => (x.id === a.id ? { ...x, enabled: !x.enabled } : x)) };
      c.log = { result: st ? "success" : "failed", before: String(st?.enabled), after: String(!st?.enabled), detail: a.id };
      return;
    }
    case "duplicateStrategy": {
      const st = s.strategies.find((x) => x.id === a.id);
      if (!st) { c.log = { result: "failed", detail: a.id }; return; }
      const id = nextId(c, "ST-", 4);
      const { en: _en, ...rest } = st;
      c.s = { ...c.s, strategies: [{ ...rest, id, name: `${st.name}（副本）`, enabled: false, preset: false, priority: st.priority + 10 }, ...c.s.strategies] };
      c.log = { result: "success", detail: `${a.id} → ${id}` };
      return;
    }

    case "deleteStrategy": {
      const st = s.strategies.find((x) => x.id === a.id);
      if (!st || st.preset) { c.log = { result: "failed", detail: `${a.id}: ${st ? "preset_protected" : "not_found"}` }; return; }
      c.s = { ...s, strategies: s.strategies.filter((x) => x.id !== a.id) };
      c.log = { result: "success", before: st.name, detail: a.id };
      return;
    }

    // ---------- KYC agent ----------
    case "kycIdentify": {
      const ids = new Set(a.customerIds);
      let n = 0;
      const today = new Date(c.at);
      c.s = { ...c.s, customers: c.s.customers.map((u) => {
        if (!ids.has(u.id) || u.kycStatus === "passed" || u.kycIdentifiedAt) return u;
        n++;
        const b = u.kycBlocker ?? inferKycBlocker(u, today);
        return { ...u, kycIdentifiedAt: c.at, kycBlocker: b, timeline: [...u.timeline, ev(u, c.at, "agent_identify", `kyc_${b}`)] };
      }) };
      c.log = { result: n ? "success" : "failed", ...(a.customerIds.length === 1 ? { customerId: a.customerIds[0] } : {}), after: `identified × ${n}`, detail: n ? "kyc_identify" : "nothing_to_identify" };
      return;
    }
    case "setKycBlocker": {
      const r = patchCustomer(c, a.customerId, (u) => (u.kycStatus === "passed" || u.kycBlocker === a.blocker ? null : {
        ...u, kycBlocker: a.blocker, kycBlockerManual: true, kycIdentifiedAt: u.kycIdentifiedAt ?? c.at,
        timeline: [...u.timeline, ev(u, c.at, "profile_edit", `kyc_blocker:${a.blocker}`)],
      }));
      c.log = r ? { result: "success", customerId: a.customerId, before: r.before.kycBlocker ?? inferKycBlocker(r.before, new Date(c.at)), after: a.blocker, detail: "manual_blocker_fix" }
        : { result: "failed", customerId: a.customerId, detail: "blocker_unchanged" };
      return;
    }
    case "kycGuide": {
      const res = a.customerIds.map((id) => guideKyc(c, id, a.channel, a.template));
      const ok = res.filter((r) => r.result === "success").length;
      const blocked = res.filter((r) => r.result === "blocked").length;
      if (a.customerIds.length === 1) { c.log = res[0] ?? { result: "failed", detail: "empty" }; return; }
      c.log = { result: ok ? "success" : blocked ? "blocked" : "failed", after: `ok ${ok} · blocked ${blocked} · skipped ${res.length - ok - blocked}`, detail: `kyc · ${a.channel}` };
      return;
    }
    case "kycSend": {
      const v = s.conversations.find((x) => x.id === a.conversationId);
      const u = v && s.customers.find((x) => x.id === v.customerId);
      if (!v || !u || v.status === "closed") { c.log = { result: "failed", detail: "conversation_closed" }; return; }
      const tpl = takeTemplate(c, a.template);
      const fill = (t: string, lang: "zh" | "en") => t.replace("{reason}", REJECT_TEXT[u.kycRejectReason ?? "blurry_document"]?.[lang] ?? "");
      const text = fill(tpl.zh, "zh"); const textEn = fill(tpl.en, "en");
      if (blockContent(c, text, u.id)) return;
      const msg = (x: Conversation, status: "delivered" | "blocked") => ({ id: `${x.id}-m${x.messages.length + 1}`, from: x.status === "handoff" ? "human" as const : "agent" as const, text, textEn, at: c.at, status, source: `tpl:${a.template}` });
      if (!consentOk(u, v.channel)) {
        const ruleId = v.channel === "email" ? "R-CONSENT-EMAIL" : "R-CONSENT-IM";
        c.s = { ...c.s, conversations: c.s.conversations.map((x) => (x.id === v.id ? { ...x, updatedAt: c.at, messages: [...x.messages, msg(x, "blocked")] } : x)),
          tasks: c.s.tasks.map((t) => (t.id === v.taskId && ["queued", "running"].includes(t.status) ? { ...t, status: "blocked", result: "blocked", failReason: "consent_revoked" } : t)),
          rules: c.s.rules.map((r) => (r.id === ruleId ? { ...r, hits: r.hits + 1 } : r)),
          blocks: [{ id: nextId(c, "B", 4), ruleId, ...(v.taskId ? { taskId: v.taskId } : {}), customerId: u.id, excerpt: `[${v.channel}] ${text}`, at: c.at, review: "none" }, ...c.s.blocks] };
        patchCustomer(c, u.id, (x) => ({ ...x, timeline: [...x.timeline, { ...ev(x, c.at, "compliance_block", ruleId), ...(v.taskId ? { taskId: v.taskId } : {}) }] }));
        c.log = { result: "blocked", customerId: u.id, ...(v.taskId ? { taskId: v.taskId } : {}), detail: `${ruleId}: consent_revoked` };
        return;
      }
      c.s = { ...c.s, conversations: c.s.conversations.map((x) => (x.id === v.id ? { ...x, status: x.status === "handoff" ? "handoff" : "waiting_user", updatedAt: c.at, messages: [...x.messages, msg(x, "delivered")] } : x)),
        tasks: c.s.tasks.map((t) => (t.id === v.taskId && ["queued", "running"].includes(t.status) ? { ...t, status: "completed", result: "delivered", executedAt: c.at, content: text } : t)) };
      bumpChannel(c, v.channel, true);
      patchCustomer(c, u.id, (x) => ({ ...x, agentFollowUp: x.agentFollowUp === "handoff" ? "handoff" : "following", timeline: [...x.timeline, { ...ev(x, c.at, "agent_touch", v.channel), ...(v.taskId ? { taskId: v.taskId } : {}) }] }));
      c.log = { result: "success", customerId: u.id, ...(v.taskId ? { taskId: v.taskId } : {}), after: "delivered", detail: `tpl:${a.template} · ${v.id}` };
      return;
    }
    case "kycUserReply": {
      const r = USER_REPLIES[a.reply];
      const level: Conversation["intentLevel"] = a.reply === "later" ? "low" : a.reply === "ask" ? "medium" : "high";
      const n = patchConv(c, a.conversationId, (v) => (v.status === "closed" ? v : {
        ...v, status: v.status === "handoff" ? "handoff" : "open", intentLevel: level, intent: a.reply === "ask" ? "ask_documents" : a.reply === "later" ? "not_interested" : v.intent ?? "ask_documents",
        needsHandoff: v.needsHandoff || a.reply === "human",
        messages: [...v.messages.map((m) => (m.from !== "user" && m.status === "delivered" ? { ...m, status: "read" as const } : m)), { id: `${v.id}-m${v.messages.length + 1}`, from: "user", text: r.zh, textEn: r.en, at: c.at }],
      }));
      if (!n || n.status === "closed") { c.log = { result: "failed", detail: "conversation_closed" }; return; }
      patchCustomer(c, n.customerId, (u) => ({ ...u, lastLoginAt: c.at, timeline: [...u.timeline, { ...ev(u, c.at, "reply", n.channel), ...(n.taskId ? { taskId: n.taskId } : {}) }] }));
      c.log = { result: "success", customerId: n.customerId, ...(n.taskId ? { taskId: n.taskId } : {}), after: level, detail: a.reply };
      return;
    }
    case "kycUserSubmit": {
      const v = s.conversations.find((x) => x.id === a.conversationId);
      const u = v && s.customers.find((x) => x.id === v.customerId);
      if (!v || !u || v.status === "closed") { c.log = { result: "failed", detail: "conversation_closed" }; return; }
      step(c, u.stage === "kyc_rejected" ? { type: "resubmitKyc", customerId: u.id } : { type: "submitKyc", customerId: u.id });
      if (c.log?.result !== "success") return;
      const log = c.log;
      patchConv(c, v.id, (x) => ({ ...x, status: x.status === "handoff" ? "handoff" : "open", intentLevel: "high",
        messages: [...x.messages, { id: `${x.id}-m${x.messages.length + 1}`, from: "user", text: USER_REPLIES.submit.zh, textEn: USER_REPLIES.submit.en, at: c.at, source: "kyc_submit" }] }));
      c.log = { ...log, detail: `${log.detail} · ${v.id}` };
      return;
    }
    case "kycUserDecline": {
      const n = patchConv(c, a.conversationId, (v) => (v.status === "closed" ? v : { ...v, status: "open", intent: "not_interested", intentLevel: "low",
        messages: [...v.messages, { id: `${v.id}-m${v.messages.length + 1}`, from: "user", text: USER_REPLIES.decline.zh, textEn: USER_REPLIES.decline.en, at: c.at }] }));
      if (!n || n.status === "closed") { c.log = { result: "failed", detail: "conversation_closed" }; return; }
      c.s = { ...c.s, tasks: c.s.tasks.map((t) => (t.id === n.taskId && t.status === "completed" && t.result === "delivered" ? { ...t, result: "no_response" } : t)) };
      patchCustomer(c, n.customerId, (u) => ({ ...u, timeline: [...u.timeline, { ...ev(u, c.at, "reply", "decline"), ...(n.taskId ? { taskId: n.taskId } : {}) }] }));
      c.log = { result: "success", customerId: n.customerId, after: "not_interested", detail: n.id };
      return;
    }
    case "kycHandoff": {
      const u = s.customers.find((x) => x.id === a.customerId);
      if (!u || u.kycStatus === "passed" || u.ops.status === "taken") { c.log = { result: "failed", customerId: a.customerId, detail: "handoff_not_allowed" }; return; }
      const id = nextId(c, "T");
      const t: AgentTask = { id, customerId: u.id, agentId: AGENT_ID.kyc, agent: "kyc", type: u.stage === "kyc_rejected" ? "kyc_resubmit" : "kyc_guide",
        triggerReason: "high_intent_handoff", userStage: u.stage, strategyId: "ST-KYC-E", channel: "in_app", content: "人工协助（Demo）", status: "handoff",
        createdAt: c.at, handoff: true, title: "kyc:handoff" };
      c.s = { ...c.s, tasks: [t, ...c.s.tasks.map((x) => (x.customerId === u.id && x.agent === "kyc" && ["queued", "running"].includes(x.status) ? { ...x, status: "handoff" as const, handoff: true } : x))],
        conversations: c.s.conversations.map((v) => (v.customerId === u.id && v.agentId === AGENT_ID.kyc && v.status !== "closed" ? { ...v, status: "handoff", needsHandoff: true, updatedAt: c.at } : v)) };
      bumpAgent(c, AGENT_ID.kyc, "handoffs");
      patchCustomer(c, u.id, (x) => ({ ...x, agentFollowUp: "handoff", ops: pendingOps(x, c.at), kycIdentifiedAt: x.kycIdentifiedAt ?? c.at,
        tags: x.tags.includes("kyc_high_intent") ? x.tags : [...x.tags, "kyc_high_intent"], timeline: [...x.timeline, { ...ev(x, c.at, "handoff", "high_intent"), taskId: id }] }));
      c.log = { result: "success", customerId: u.id, taskId: id, before: u.ops.status, after: "pending", detail: "high_intent_handoff" };
      return;
    }
    case "closeConversation": {
      const n = patchConv(c, a.conversationId, (v) => ({ ...v, status: "closed", needsHandoff: false }));
      if (!n) return;
      c.s = { ...c.s, tasks: c.s.tasks.map((t) => (t.id === n.taskId && ["queued", "running"].includes(t.status) ? { ...t, status: "completed", result: "no_response", executedAt: c.at } : t)) };
      patchCustomer(c, n.customerId, (u) => ({ ...u, timeline: [...u.timeline, ev(u, c.at, "ops_note", `close ${n.id}`)] }));
      return;
    }
    case "pauseTasks": {
      const ids = new Set(a.taskIds);
      let n = 0;
      c.s = { ...c.s, tasks: c.s.tasks.map((t) => {
        if (!ids.has(t.id) || !!t.paused === a.paused || !["queued", "running"].includes(t.status)) return t;
        n++; return a.paused ? { ...t, paused: true } : (({ paused: _p, ...rest }) => rest)(t);
      }) };
      c.log = { result: n ? "success" : "failed", ...(a.taskIds.length === 1 ? { taskId: a.taskIds[0] } : {}), after: `${a.paused ? "paused" : "resumed"} × ${n}`, detail: n ? "pause" : "no_open_tasks" };
      return;
    }
    case "upsertKnowledge": {
      if (!a.item.title.trim() || !a.item.body.trim()) { c.log = { result: "failed", detail: "empty_fields" }; return; }
      if (blockContent(c, `${a.item.title} ${a.item.body}`)) return;
      const ex = a.item.id ? s.knowledge.find((x) => x.id === a.item.id) : undefined;
      const k: KnowledgeItem = ex ? { ...ex, ...a.item, id: ex.id, updatedAt: c.at } : { ...a.item, id: nextId(c, "KB-", 4), uses: 0, updatedAt: c.at, preset: false };
      c.s = { ...c.s, knowledge: ex ? c.s.knowledge.map((x) => (x.id === k.id ? k : x)) : [k, ...c.s.knowledge] };
      c.log = { result: "success", after: ex ? "updated" : "created", detail: `${k.id} ${k.title}` };
      return;
    }
    case "deleteKnowledge": {
      const k = s.knowledge.find((x) => x.id === a.id);
      if (!k || k.preset) { c.log = { result: "failed", detail: `${a.id}: ${k ? "preset_protected" : "not_found"}` }; return; }
      c.s = { ...s, knowledge: s.knowledge.filter((x) => x.id !== a.id) };
      c.log = { result: "success", before: k.title, detail: a.id };
      return;
    }
    case "toggleKnowledge": {
      const k = s.knowledge.find((x) => x.id === a.id);
      if (!k) { c.log = { result: "failed", detail: "not_found" }; return; }
      const status = k.status === "enabled" ? "disabled" : "enabled";
      c.s = { ...s, knowledge: s.knowledge.map((x) => (x.id === a.id ? { ...x, status, updatedAt: c.at } : x)) };
      c.log = { result: "success", before: k.status, after: status, detail: a.id };
      return;
    }
    case "upsertTemplate": {
      if (!a.zh.trim() || !a.en.trim()) { c.log = { result: "failed", detail: "empty_fields" }; return; }
      if (blockContent(c, `${a.zh} ${a.en}`)) return;
      c.s = { ...s, templates: s.templates.map((x) => (x.id === a.id ? { ...x, zh: a.zh, en: a.en, updatedAt: c.at } : x)) };
      c.log = { result: "success", after: "updated", detail: a.id };
      return;
    }

    // ---------- channels ----------
    case "connectChannel": {
      const ch = s.channels.find((x) => x.id === a.channel);
      const status = a.connected ? "connected" : "error";
      c.s = { ...s, channels: s.channels.map((x) => (x.id === a.channel ? { ...x, connection: status, ...(a.connected && x.authorization === "expired" ? { authorization: "valid" as const } : {}) } : x)) };
      c.log = { result: a.connected ? "success" : "failed", before: ch?.connection, after: status, detail: a.channel };
      return;
    }
    case "sendMessage": {
      const ch = s.channels.find((x) => x.id === a.channel);
      if (!ch) return;
      if (ch.connection !== "connected") { c.log = { result: "failed", detail: `${a.channel}: ${ch.connection}` }; return; }
      if (ch.authorization === "expired") { c.log = { result: "blocked", detail: `${a.channel}: auth_expired` }; return; }
      if (ch.rateLimitPerDay && ch.sentToday >= ch.rateLimitPerDay) {
        c.s = { ...c.s, rules: c.s.rules.map((r) => (r.id === "R-FREQ-72H" ? { ...r, hits: r.hits + 1 } : r)) };
        c.log = { result: "blocked", detail: `${a.channel}: rate_limited` }; return;
      }
      bumpChannel(c, a.channel, a.outcome === "success");
      c.log = { result: a.outcome === "success" ? "success" : "failed", detail: a.channel };
      return;
    }
    case "revokeChannelAuth":
      c.s = { ...s, channels: s.channels.map((x) => (x.id === a.channel ? { ...x, authorization: "expired" } : x)) };
      c.log = { result: "success", before: "valid", after: "expired", detail: a.channel };
      return;
    case "rateLimitChannel":
      c.s = { ...s, channels: s.channels.map((x) => (x.id === a.channel ? { ...x, sentToday: x.rateLimitPerDay } : x)) };
      c.log = { result: "success", detail: `${a.channel}: limit reached` };
      return;

    // ---------- experiments ----------
    case "createExperiment": {
      const id = `EXP-${String(s.experiments.length + 1).padStart(3, "0")}`;
      const ratio = 1 - a.holdoutPct / 100;
      const e: Experiment = { id, name: a.name, goal: a.goal, type: a.expType, status: "draft", holdoutPct: a.holdoutPct, derived: false, startAt: c.at,
        groups: [{ kind: "treatment", ratio, users: 0, exposed: 0, conversions: 0 }, { kind: "control", ratio: 1 - ratio, users: 0, exposed: 0, conversions: 0 }] };
      c.s = { ...c.s, experiments: [...c.s.experiments, e] };
      c.log = { result: "success", after: "draft", detail: `${id} ${a.name}` };
      return;
    }
    case "assignUsers":
      patchExp(c, a.experimentId, (e) => {
        if (e.derived) return null;
        const tr = Math.round(a.count * e.groups[0].ratio);
        return { ...e, status: e.status === "draft" ? "running" : e.status, groups: [{ ...e.groups[0], users: e.groups[0].users + tr }, { ...e.groups[1], users: e.groups[1].users + a.count - tr }] };
      });
      return;
    case "simulateExposure":
      patchExp(c, a.experimentId, (e) => (e.derived || e.status !== "running" ? null : { ...e, groups: [{ ...e.groups[0], exposed: Math.min(e.groups[0].users, e.groups[0].exposed + a.count) }, e.groups[1]] }));
      return;
    case "simulateConversion":
      patchExp(c, a.experimentId, (e) => {
        if (e.derived || e.status !== "running") return null;
        const i = a.group === "treatment" ? 0 : 1;
        const g = e.groups[i];
        const ng = { ...g, conversions: Math.min(g.users, g.conversions + a.count) };
        return { ...e, groups: i === 0 ? [ng, e.groups[1]] : [e.groups[0], ng] };
      });
      return;
    case "setExperimentStatus":
      patchExp(c, a.experimentId, (e) => ({ ...e, status: a.status, ...(a.status === "completed" ? { endAt: c.at } : {}) }));
      return;
    case "generateReport":
      patchExp(c, a.experimentId, (e) => ({ ...e, reportAt: c.at }));
      return;

    // ---------- compliance ----------
    case "upsertRule": {
      const exists = s.rules.some((x) => x.id === a.rule.id);
      const rule = exists ? a.rule : { ...a.rule, id: a.rule.id || nextId(c, "R-", 4), hits: 0 };
      c.s = { ...c.s, rules: exists ? c.s.rules.map((x) => (x.id === rule.id ? rule : x)) : [...c.s.rules, rule] };
      c.log = { result: "success", after: exists ? "updated" : "created", detail: `${rule.id} ${rule.name}` };
      return;
    }
    case "toggleRule": {
      const r = s.rules.find((x) => x.id === a.id);
      c.s = { ...s, rules: s.rules.map((x) => (x.id === a.id ? { ...x, enabled: !x.enabled } : x)) };
      c.log = { result: r ? "success" : "failed", before: String(r?.enabled), after: String(!r?.enabled), detail: a.id };
      return;
    }
    case "testContent": {
      const hit = checkContent(s.rules, a.text);
      if (hit.length) {
        c.s = { ...c.s, rules: c.s.rules.map((r) => (hit.some((h) => h.id === r.id) ? { ...r, hits: r.hits + 1 } : r)),
          blocks: [{ id: nextId(c, "B", 4), ruleId: hit[0]!.id, ...(a.taskId ? { taskId: a.taskId } : {}), ...(a.customerId ? { customerId: a.customerId } : {}), excerpt: a.text, at: c.at, review: "pending" }, ...c.s.blocks] };
      }
      c.log = { result: hit.length ? "blocked" : "success", detail: hit.length ? `${hit.map((h) => h.id).join(",")}: ${a.text}` : a.text };
      return;
    }
    case "reviewBlock": {
      const b = s.blocks.find((x) => x.id === a.id);
      c.s = { ...s, blocks: s.blocks.map((x) => (x.id === a.id ? { ...x, review: a.decision } : x)) };
      c.log = { result: b ? "success" : "failed", before: b?.review, after: a.decision, detail: a.id };
      return;
    }

    // ---------- billing ----------
    case "updateBillingParams": {
      const before = s.billingParams;
      const p = { ...before, ...a.params };
      c.s = { ...s, billingParams: p };
      c.log = { result: "success", before: `${before.baseFee}/${before.kycFeePerIncremental}/${before.monthlyCap}`, after: `${p.baseFee}/${p.kycFeePerIncremental}/${p.monthlyCap}`, detail: "demo_params" };
      return;
    }
    case "simulateCap": {
      const before = s.billingParams;
      const cap = Math.max(1, before.kycFeePerIncremental * 10);
      c.s = { ...s, billingParams: { ...before, monthlyCap: cap } };
      c.log = { result: "success", before: String(before.monthlyCap), after: String(cap), detail: "cap_triggered" };
      return;
    }
    case "generateBill": {
      const b = computeBilling(a.incrementalKyc, s.billingParams);
      const id = `BILL-${a.period}`;
      const bill = { id, client: DEMO_CLIENT, period: a.period, baseFee: b.baseFee, incrementalKyc: a.incrementalKyc, feePerUser: s.billingParams.kycFeePerIncremental,
        performanceFee: b.performanceFee, monthlyCap: s.billingParams.monthlyCap, capApplied: b.capApplied, total: b.total, status: "draft" as const, reconciliation: "pending" as const, createdAt: c.at };
      c.s = { ...s, bills: [...s.bills.filter((x) => x.id !== id), bill] };
      c.log = { result: "success", after: "draft", detail: `${id} · ${b.total} USDT` };
      return;
    }
    case "reconcileBill": {
      const bl = s.bills.find((x) => x.id === a.id);
      c.s = { ...s, bills: s.bills.map((x) => (x.id === a.id ? { ...x, reconciliation: a.matched ? "matched" : "mismatch", status: x.status === "draft" ? "issued" : x.status } : x)) };
      c.log = { result: bl ? (a.matched ? "success" : "failed") : "failed", before: bl?.reconciliation, after: a.matched ? "matched" : "mismatch", detail: a.id };
      return;
    }
    case "confirmBill": {
      const bl = s.bills.find((x) => x.id === a.id);
      if (!bl || bl.reconciliation !== "matched") { c.log = { result: "failed", detail: `${a.id}: not_reconciled` }; return; }
      c.s = { ...s, bills: s.bills.map((x) => (x.id === a.id ? { ...x, status: "confirmed" } : x)) };
      c.log = { result: "success", before: bl.status, after: "confirmed", detail: a.id };
      return;
    }

    // ---------- integrations ----------
    case "upsertIntegration": {
      const exists = s.integrations.find((x) => x.id === a.integration.id);
      const it: Integration = { errors: [], syncLogs: [], ...exists, ...a.integration, id: a.integration.id || nextId(c, "INT-", 4) };
      c.s = { ...c.s, integrations: exists ? c.s.integrations.map((x) => (x.id === it.id ? it : x)) : [...c.s.integrations, it] };
      c.log = { result: "success", after: exists ? "updated" : "created", detail: `${it.id} ${it.name}` };
      return;
    }
    case "editMapping":
      c.s = { ...s, integrations: s.integrations.map((x) => (x.id === a.id ? { ...x, fieldMapping: a.fieldMapping } : x)) };
      c.log = { result: "success", detail: `${a.id}: ${a.fieldMapping.length} fields` };
      return;
    case "syncIntegration": {
      const it = s.integrations.find((x) => x.id === a.id);
      if (!it) return;
      const rows = a.ok ? 20 + (s.seq % 400) : 0;
      const logId = nextId(c, "S", 4);
      c.s = { ...c.s, integrations: c.s.integrations.map((x) => (x.id === a.id ? {
        ...x, status: a.ok ? "connected" : "error", lastSyncAt: c.at,
        syncLogs: [{ id: logId, at: c.at, ok: a.ok, rows }, ...x.syncLogs],
        errors: a.ok ? x.errors : [{ at: c.at, message: "connection_refused" }, ...x.errors],
      } : x)) };
      c.log = { result: a.ok ? "success" : "failed", before: it.status, after: a.ok ? "connected" : "error", detail: `${a.id} · ${rows} rows` };
      return;
    }
    case "setMasking":
      c.s = { ...s, integrations: s.integrations.map((x) => (x.id === a.id ? { ...x, masking: a.masking } : x)) };
      c.log = { result: "success", after: a.masking, detail: a.id };
      return;

    case "resolveIssue":
      c.s = { ...s, issues: s.issues.map((i) => (i.id === a.id ? { ...i, resolved: true } : i)) };
      c.log = { result: "success", before: "open", after: "resolved", detail: a.id };
      return;
  }
}

const GUIDE: Record<string, string> = {
  blurry_document: "您的证件照片不够清晰，请在光线充足处重新拍摄并确保四角完整（Demo）",
  name_mismatch: "证件姓名与填写信息不一致，请核对后重新提交（Demo）",
  expired_document: "证件已过期，请使用有效期内的证件补交（Demo）",
  selfie_failed: "人脸核验未通过，请摘下眼镜、正对镜头重新验证（Demo）",
  kyc: "完成身份认证只需 3 分钟，准备好有效证件即可开始（Demo）",
  deposit: "完成首次入金后即可开始交易，这里是入金步骤说明（Demo）",
  reactivation: "好久不见，您的账户一切安全，欢迎回来看看最新功能（Demo）",
};

/** Run content rules; on a hit, record the block, bump rule hits and set a blocked log. */
function blockContent(c: Ctx, text: string, customerId?: string) {
  const hit = checkContent(c.s.rules, text);
  if (!hit.length) return false;
  c.s = { ...c.s, rules: c.s.rules.map((r) => (hit.some((h) => h.id === r.id) ? { ...r, hits: r.hits + 1 } : r)),
    blocks: [{ id: nextId(c, "B", 4), ruleId: hit[0]!.id, ...(customerId ? { customerId } : {}), excerpt: text.trim().slice(0, 120), at: c.at, review: "pending" }, ...c.s.blocks] };
  c.log = { result: "blocked", ...(customerId ? { customerId } : {}), detail: `${hit[0]!.id}: content` };
  return true;
}

const consentOk = (u: Customer, ch: Channel) => (ch === "in_app" || ch === "sms" ? true : u.consent[ch]);

function takeTemplate(c: Ctx, id: TemplateKind) {
  const t = c.s.templates.find((x) => x.id === id) ?? { id, zh: GUIDE["kyc"]!, en: GUIDE["kyc"]!, uses: 0, updatedAt: c.at };
  c.s = { ...c.s, templates: c.s.templates.map((x) => (x.id === id ? { ...x, uses: x.uses + 1 } : x)) };
  return t;
}

function pendingOps(u: Customer, at: string): Customer["ops"] {
  return u.ops.status === "taken" || u.ops.status === "pending" ? u.ops : { status: "pending", history: [...u.ops.history, ops(u.id, at, "pending", u.owner, "agent_handoff")] };
}

const DEFAULT_TPL: Record<KycBlocker, TemplateKind> = { materials: "materials", address: "address", rejected: "reject", process: "interrupt", trust: "first_guide", stalled: "interrupt" };

/** One KYC guide: pick strategy, check limits and consent, create the task and send (or block) the message. */
function guideKyc(c: Ctx, customerId: string, channel: Channel, template?: TemplateKind): NonNullable<Ctx["log"]> {
  const u = c.s.customers.find((x) => x.id === customerId);
  if (!u || u.kycStatus === "passed") return { result: "failed", customerId, detail: "kyc_already_passed" };
  if (u.ops.status === "taken") return { result: "failed", customerId, detail: "human_owned" };
  const today = new Date(c.at);
  const stId = kycStrategyFor(u, today);
  const st = c.s.strategies.find((x) => x.id === stId);
  if (st && !st.enabled) return { result: "failed", customerId, detail: `${stId}: strategy_disabled` };
  const touches = c.s.tasks.filter((t) => t.customerId === u.id && t.agent === "kyc" && t.strategyId === stId && t.status !== "cancelled" && t.status !== "blocked").length;
  if (st?.maxTouches && touches >= st.maxTouches) {
    c.s = { ...c.s, rules: c.s.rules.map((r) => (r.id === "R-FREQ-72H" ? { ...r, hits: r.hits + 1 } : r)) };
    return { result: "blocked", customerId, detail: `${stId}: max_touches ${st.maxTouches}` };
  }
  // identify first so the task carries the blocker
  if (!u.kycIdentifiedAt || !u.kycBlocker) {
    const b = u.kycBlocker ?? inferKycBlocker(u, today);
    patchCustomer(c, u.id, (x) => ({ ...x, kycIdentifiedAt: x.kycIdentifiedAt ?? c.at, kycBlocker: b, timeline: [...x.timeline, ev(x, c.at, "agent_identify", `kyc_${b}`)] }));
  }
  const cur = c.s.customers.find((x) => x.id === customerId)!;
  step(c, { type: "createTask", customerId, agent: "kyc", channel });
  const log = c.log;
  if (!log?.taskId) return log ?? { result: "failed", customerId, detail: "task_not_created" };
  const taskId = log.taskId;
  const tid = template ?? DEFAULT_TPL[kycBlockerOf(cur, today)];
  const tpl = takeTemplate(c, tid);
  const fill = (t: string, lang: "zh" | "en") => t.replace("{reason}", REJECT_TEXT[cur.kycRejectReason ?? "blurry_document"]?.[lang] ?? "");
  const blocked = log.result === "blocked";
  const text = fill(tpl.zh, "zh");
  if (!blocked) {
    c.s = { ...c.s, tasks: c.s.tasks.map((t) => (t.id === taskId ? { ...t, status: "completed", result: "delivered", executedAt: c.at, content: text } : t)) };
    bumpAgent(c, AGENT_ID.kyc, "runs"); bumpAgent(c, AGENT_ID.kyc, "successes"); bumpChannel(c, channel, true);
  } else {
    c.s = { ...c.s, tasks: c.s.tasks.map((t) => (t.id === taskId ? { ...t, content: text } : t)),
      blocks: c.s.blocks.map((b) => (b.taskId === taskId ? { ...b, excerpt: `[${channel}] ${text}` } : b)) };
  }
  const msg = (v: Conversation) => ({ id: `${v.id}-m${v.messages.length + 1}`, from: "agent" as const, text, textEn: fill(tpl.en, "en"), at: c.at, status: blocked ? "blocked" as const : "delivered" as const, source: `tpl:${tid}` });
  const conv = c.s.conversations.find((v) => v.customerId === u.id && v.agentId === AGENT_ID.kyc && v.channel === channel && v.status !== "closed");
  if (conv) {
    c.s = { ...c.s, conversations: c.s.conversations.map((v) => (v.id === conv.id ? { ...v, taskId, status: blocked ? v.status : "waiting_user", messages: [...v.messages, msg(v)], updatedAt: c.at } : v)) };
  } else {
    const id = nextId(c, "CV", 4);
    const v: Conversation = { id, customerId: u.id, agentId: AGENT_ID.kyc, taskId, channel, messages: [], intentLevel: "unknown", status: blocked ? "open" : "waiting_user", needsHandoff: false, startedAt: c.at, updatedAt: c.at };
    c.s = { ...c.s, conversations: [{ ...v, messages: [msg(v)] }, ...c.s.conversations] };
  }
  return { ...log, after: blocked ? "blocked" : "delivered", detail: `${stId} · ${channel} · tpl:${tid}` };
}

function ops(uid: string, at: string, kind: OpsRecord["kind"], owner: string, text: string): OpsRecord {
  return { id: `${uid}-ops-${kind}-${at}`, at, kind, owner, text };
}

function bumpVersion(v: string) {
  const m = /^v(\d+)\.(\d+)$/.exec(v);
  return m ? `v${m[1]}.${Number(m[2]) + 1}` : v;
}

/** Apply one business event. Returns the new state; every event writes one audit entry. */
export function applyAction(state: DemoState, a: EngineAction): DemoState {
  const c: Ctx = { s: state, at: a.at ?? new Date().toISOString(), log: null };
  step(c, a);
  const log = c.log ?? { result: "success" as const, detail: "" };
  const id = nextId(c, "A");
  const entry: AuditLog = { id, actor: ACTOR, action: a.type, module: moduleOf(a.type), at: c.at, ...log };
  return { ...c.s, audit: [entry, ...c.s.audit].slice(0, 500) };
}

export function reducer(state: DemoState, action: Action): DemoState {
  if (action.type === "hydrate") return action.state;
  if (action.type === "reset") return seedData();
  return applyAction(state, action);
}
