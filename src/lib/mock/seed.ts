import type {
  Agent, AgentDecision, AgentKind, AgentTask, AuditLog, Bill, BillingParams, BlockRecord, Channel, ChannelConfig,
  ComplianceRule, Conversation, Customer, Experiment, Integration, LifecycleEvent, LifecycleStage, PendingIssue, Strategy,
} from "./types";

// Deterministic PRNG so SSR and client render identical Demo data.
export function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export const SCHEMA_VERSION = 3;

const STAGES: { stage: LifecycleStage; weight: number }[] = [
  { stage: "registered_no_kyc", weight: 0.26 },
  { stage: "kyc_rejected", weight: 0.1 },
  { stage: "kyc_passed_no_deposit", weight: 0.16 },
  { stage: "deposited_no_trade", weight: 0.08 },
  { stage: "active", weight: 0.25 },
  { stage: "dormant", weight: 0.15 },
];
const REGIONS = ["SG", "HK", "AE", "TR", "BR", "VN", "PH", "NG"];
const BLOCKERS = ["documents", "operation", "channel", "trust", "complex"] as const;
const CHANNELS: Channel[] = ["in_app", "email", "im"];
const REJECT = ["blurry_document", "name_mismatch", "expired_document", "selfie_failed"] as const;
const SYMBOLS = ["BTC/USDT", "ETH/USDT", "SOL/USDT", "XRP/USDT", "DOGE/USDT"];
export const OWNERS = ["Ops-Amy", "Ops-Ken", "Ops-Mia"];
export const DEMO_CLIENT = "Demo Exchange（示例）";

export const DEMO_TODAY = new Date("2026-12-02T08:00:00Z");
const day = 86400000;
export const iso = (offsetDays: number) => new Date(DEMO_TODAY.getTime() - offsetDays * day).toISOString();

export const AGENT_ID: Record<AgentKind, string> = { kyc: "AG-KYC", deposit: "AG-DEP", reactivation: "AG-REA" };

/** Derived status fields that follow from a lifecycle stage. */
export function stageFields(stage: LifecycleStage) {
  const kycDone = stage !== "registered_no_kyc" && stage !== "kyc_rejected";
  const deposited = stage === "deposited_no_trade" || stage === "active" || stage === "dormant";
  return {
    kycStatus: (stage === "registered_no_kyc" ? "not_submitted" : stage === "kyc_rejected" ? "rejected" : "passed") as Customer["kycStatus"],
    depositStatus: (deposited ? "deposited" : "none") as Customer["depositStatus"],
    firstDepositDone: deposited,
    firstTradeDone: stage === "active" || stage === "dormant",
    kycDone,
  };
}

export const DEFAULT_BILLING: BillingParams = { baseFee: 3000, kycFeePerIncremental: 12, monthlyCap: 1500 };

const CONTENT: Record<string, string> = {
  documents: "提醒准备有效证件并说明拍摄要求",
  operation: "分步讲解 KYC 提交流程",
  channel: "改用已授权渠道重新提醒",
  trust: "说明平台安全与数据保护措施",
  complex: "建议人工客服协助",
};

export function seedData() {
  const r = rng(20261202);
  const r2 = rng(777);
  const customers: Customer[] = [];
  const tasks: AgentTask[] = [];
  const decisions: AgentDecision[] = [];
  const conversations: Conversation[] = [];

  for (let i = 0; i < 480; i++) {
    let x = r();
    let stage: LifecycleStage = "active";
    for (const s of STAGES) {
      if (x < s.weight) { stage = s.stage; break; }
      x -= s.weight;
    }
    const regDays = stage === "dormant" ? 120 + Math.floor(r() * 300) : Math.floor(r() * 60);
    const id = `U${String(100000 + i * 37).slice(-6)}`;
    const timeline: LifecycleEvent[] = [
      { id: `${id}-e0`, at: iso(regDays), type: "register", note: "register" },
    ];
    if (stage !== "registered_no_kyc") timeline.push({ id: `${id}-e1`, at: iso(regDays - 1), type: "kyc_submit", note: "kyc_submit" });
    if (stage === "kyc_passed_no_deposit") timeline.push({ id: `${id}-e2`, at: iso(Math.max(0, regDays - 2)), type: "kyc_pass", note: "kyc_pass" });
    if (stage === "kyc_rejected") timeline.push({ id: `${id}-e2`, at: iso(Math.max(0, regDays - 2)), type: "kyc_reject", note: "kyc_reject" });
    const needsAgent = stage === "registered_no_kyc" || stage === "kyc_rejected" || stage === "kyc_passed_no_deposit" || stage === "dormant";
    const blocker = needsAgent ? BLOCKERS[Math.floor(r() * BLOCKERS.length)] : undefined;
    const group = r() < (stage === "kyc_passed_no_deposit" ? 0.87 : 0.78) ? "treatment" : "control";
    const kycCohort = stage === "registered_no_kyc" || stage === "kyc_rejected" || (stage === "kyc_passed_no_deposit" && regDays < 45);
    const imAuthorized = r() < 0.55;
    const f = stageFields(stage);
    const traded = f.firstTradeDone;
    const tradeCount = traded ? 1 + Math.floor(r2() * (stage === "dormant" ? 40 : 120)) : 0;
    const sym = traded ? SYMBOLS.filter((_, k) => k === 0 || r2() < 0.4) : [];
    const btc = 30 + Math.floor(r2() * 50);
    const c: Customer = {
      id,
      maskedName: `${String.fromCharCode(65 + (i % 26))}***${String.fromCharCode(97 + ((i * 7) % 26))}`,
      maskedEmail: `${String.fromCharCode(97 + (i % 26))}***@${["gmail.com", "outlook.com", "proton.me"][i % 3]}`,
      region: REGIONS[i % REGIONS.length] ?? "SG",
      registeredAt: iso(regDays),
      level: traded ? (["VIP0", "VIP1", "VIP2", "VIP3"] as const)[Math.floor(r2() * 4)] ?? "VIP0" : "VIP0",
      stage,
      kycStatus: f.kycStatus,
      ...(stage === "kyc_rejected" ? { kycRejectReason: REJECT[Math.floor(r2() * REJECT.length)] ?? "blurry_document" } : {}),
      depositStatus: f.depositStatus,
      firstDepositDone: f.firstDepositDone,
      firstTradeDone: f.firstTradeDone,
      lastLoginAt: iso(stage === "dormant" ? 90 + Math.floor(r2() * 200) : Math.floor(r2() * Math.max(1, regDays))),
      ...(traded ? { lastTradeAt: iso(stage === "dormant" ? 100 + Math.floor(r2() * 200) : Math.floor(r2() * 14)) } : {}),
      tradeCount,
      tradeSymbols: sym,
      holdings: f.firstDepositDone ? [{ asset: "BTC", pct: btc }, { asset: "USDT", pct: 100 - btc }] : [],
      experimentGroup: group,
      kycCohort,
      imAuthorized,
      consent: { in_app: true, email: r2() < 0.9, im: imAuthorized },
      tags: [
        ...(r2() < 0.2 ? ["high_potential"] : []),
        ...(stage === "dormant" ? ["dormant"] : []),
        ...(blocker === "complex" ? ["needs_review"] : []),
      ],
      agentFollowUp: "none",
      owner: OWNERS[i % OWNERS.length] ?? "Ops-Amy",
      timeline,
      ...(blocker ? { blocker } : {}),
    };
    customers.push(c);

    if (needsAgent && c.experimentGroup === "treatment") {
      const agent: AgentKind = stage === "dormant" ? "reactivation" : stage === "kyc_passed_no_deposit" ? "deposit" : "kyc";
      const y = r();
      const status: AgentTask["status"] =
        blocker === "complex" ? "handoff" : y < 0.15 ? "queued" : y < 0.3 ? "running" : y < 0.9 ? "completed" : "failed";
      const channel = CHANNELS[Math.floor(r() * 3)] ?? "in_app";
      const createdOffset = Math.floor(r() * 30);
      const tid = `T${String(tasks.length + 1).padStart(5, "0")}`;
      const blocked = channel === "im" && !c.imAuthorized && status === "failed";
      tasks.push({
        id: tid, customerId: id, agentId: AGENT_ID[agent], agent, channel,
        type: agent === "kyc" ? (stage === "kyc_rejected" ? "kyc_resubmit" : "kyc_guide") : agent === "deposit" ? "deposit_guide" : "reactivation",
        triggerReason: `blocker_${blocker}`, userStage: stage, strategyId: `ST-${agent.toUpperCase()}-${blocker}`,
        content: CONTENT[blocker ?? "documents"] ?? "",
        status: blocked ? "blocked" : status,
        createdAt: iso(createdOffset),
        ...(status === "completed" || status === "failed" ? { executedAt: iso(createdOffset) } : {}),
        ...(status === "completed" ? { result: "delivered" as const } : {}),
        handoff: status === "handoff",
        ...(status === "failed" ? { failReason: blocked ? "consent_revoked" as const : "channel_error" as const } : {}),
        title: `${agent}:${blocker ?? "none"}`,
      });
      c.agentFollowUp = status === "handoff" ? "handoff" : "following";
      decisions.push({
        id: `D${tid.slice(1)}`, customerId: id, taskId: tid,
        strategy: `${agent}_${blocker}`, reason: `blocker_${blocker}`, approved: status !== "queued",
        ...(channel === "im" && !c.imAuthorized ? { blockedByRule: "R-CONSENT-IM" } : {}),
      });
      c.timeline.push({ id: `${id}-t`, at: iso(createdOffset), type: "agent_touch", note: channel });

      if (conversations.length < 60 && status !== "queued") {
        const replied = r2() < 0.6;
        const started = iso(createdOffset);
        conversations.push({
          id: `CV${String(conversations.length + 1).padStart(4, "0")}`, customerId: id, agentId: AGENT_ID[agent], taskId: tid, channel,
          messages: [
            { id: `${tid}-m1`, from: "agent", text: CONTENT[blocker ?? "documents"] ?? "", at: started },
            ...(replied ? [{ id: `${tid}-m2`, from: "user" as const, text: blocker === "trust" ? "我的资料安全吗？" : "需要准备什么材料？", at: started }] : []),
          ],
          ...(replied ? { intent: blocker === "trust" ? "ask_safety" as const : "ask_documents" as const } : {}),
          intentLevel: replied ? (r2() < 0.5 ? "high" : "medium") : "unknown",
          ...(replied && blocker ? { detectedBlocker: blocker } : {}),
          status: status === "handoff" ? "handoff" : replied ? "open" : "waiting_user",
          needsHandoff: status === "handoff",
          startedAt: started, updatedAt: started,
        });
      }
    }
  }

  const count = (k: AgentKind, s?: AgentTask["status"]) => tasks.filter((t) => t.agent === k && (!s || t.status === s)).length;
  const mkAgent = (kind: AgentKind, name: string, module: Agent["module"], version: string, status: Agent["status"]): Agent => ({
    id: AGENT_ID[kind], name, kind, module, status, version,
    config: { maxTouchesPer72h: 2, autoHandoffOnComplex: true, preferredChannel: "in_app", tone: "friendly" },
    runs: count(kind), successes: count(kind, "completed"), failures: count(kind, "failed"), handoffs: count(kind, "handoff"),
    lastRunAt: iso(0), createdAt: iso(90),
  });
  const agents: Agent[] = [
    mkAgent("kyc", "KYC 转化 Agent", "/kyc-agent", "v2.1", "running"),
    mkAgent("deposit", "首充与首交 Agent", "/deposit-agent", "v1.3", "running"),
    mkAgent("reactivation", "休眠召回 Agent", "/reactivation-agent", "v0.9", "paused"),
  ];

  const strategies: Strategy[] = BLOCKERS.flatMap((b, k) => (["kyc", "deposit", "reactivation"] as AgentKind[]).map((a) => ({
    id: `ST-${a.toUpperCase()}-${b}`, name: `${a}·${b}`, agentId: AGENT_ID[a],
    audience: a === "kyc" ? "registered_no_kyc,kyc_rejected" : a === "deposit" ? "kyc_passed_no_deposit" : "dormant",
    trigger: `blocker=${b}`, rationale: CONTENT[b] ?? "", action: CONTENT[b] ?? "", priority: k + 1,
    channels: b === "channel" ? ["email", "in_app"] : ["in_app", "email", "im"],
    frequencyLimit: "2/72h", enabled: !(a === "reactivation" && b === "complex"), goal: a === "kyc" ? "kyc_pass" : a === "deposit" ? "first_deposit" : "reactivation",
  })));

  const chStat = (ch: Channel) => {
    const ts = tasks.filter((t) => t.channel === ch);
    return { sent: ts.length, succeeded: ts.filter((t) => t.status === "completed").length, failed: ts.filter((t) => t.status === "failed" || t.status === "blocked").length };
  };
  const channels: ChannelConfig[] = [
    { id: "in_app", connection: "connected", authorization: "not_required", ...chStat("in_app"), rateLimitPerDay: 5000, sentToday: 112, lastRunAt: iso(0) },
    { id: "email", connection: "connected", authorization: "valid", ...chStat("email"), rateLimitPerDay: 3000, sentToday: 86, lastRunAt: iso(0) },
    { id: "im", connection: "connected", authorization: "valid", ...chStat("im"), rateLimitPerDay: 800, sentToday: 41, lastRunAt: iso(0) },
    { id: "sms", connection: "reserved", authorization: "not_required", sent: 0, succeeded: 0, failed: 0, rateLimitPerDay: 0, sentToday: 0 },
  ];

  const experiments: Experiment[] = [
    { id: "EXP-001", name: "KYC 驳回补交引导 v2", goal: "kyc_pass", type: "ab", status: "running", holdoutPct: 20, derived: true, startAt: iso(60),
      groups: [{ kind: "treatment", ratio: 0.8, users: 0, exposed: 0, conversions: 0 }, { kind: "control", ratio: 0.2, users: 0, exposed: 0, conversions: 0 }] },
    { id: "EXP-002", name: "首充引导陪伴 v1", goal: "first_deposit", type: "holdout", status: "running", holdoutPct: 15, derived: false, startAt: iso(30),
      groups: [{ kind: "treatment", ratio: 0.85, users: 68, exposed: 61, conversions: 19 }, { kind: "control", ratio: 0.15, users: 12, exposed: 0, conversions: 2 }] },
    { id: "EXP-003", name: "休眠召回市场事件提醒", goal: "reactivation", type: "ab", status: "draft", holdoutPct: 20, derived: false, startAt: iso(0),
      groups: [{ kind: "treatment", ratio: 0.8, users: 0, exposed: 0, conversions: 0 }, { kind: "control", ratio: 0.2, users: 0, exposed: 0, conversions: 0 }] },
  ];

  const rules: ComplianceRule[] = [
    { id: "R-CONSENT-IM", name: "IM 渠道授权检查", kind: "consent", enabled: true, hits: 0 },
    { id: "R-FREQ-72H", name: "72 小时内最多 2 次触达", kind: "frequency", enabled: true, hits: 41, pattern: "2/72h" },
    { id: "R-QUIET", name: "当地 22:00—08:00 静默期", kind: "quiet_period", enabled: true, hits: 27, pattern: "22-08" },
    { id: "R-NO-ADVICE", name: "禁止投资建议与收益承诺", kind: "content", enabled: true, hits: 9, pattern: "稳赚,保本,翻倍" },
    { id: "R-INV-ADVICE", name: "投资建议拦截", kind: "investment_advice", enabled: true, hits: 6, pattern: "建议买入,建议卖出,抄底" },
    { id: "R-RETURN", name: "收益承诺拦截", kind: "return_promise", enabled: true, hits: 4, pattern: "收益,年化,guaranteed" },
    { id: "R-REVIEW", name: "复杂身份问题人工审核", kind: "manual_review", enabled: true, hits: 0 },
    { id: "R-MASK", name: "个人信息脱敏展示", kind: "masking", enabled: true, hits: 0 },
  ];
  rules[0]!.hits = decisions.filter((d) => d.blockedByRule === "R-CONSENT-IM").length;
  rules[6]!.hits = tasks.filter((t) => t.status === "handoff").length;

  const blocks: BlockRecord[] = [
    { id: "B0001", ruleId: "R-RETURN", excerpt: "完成 KYC 后首充即享 20% 收益", at: iso(1), review: "pending" },
    { id: "B0002", ruleId: "R-INV-ADVICE", excerpt: "现在是抄底 BTC 的好时机", at: iso(3), review: "rejected" },
    { id: "B0003", ruleId: "R-NO-ADVICE", excerpt: "稳赚不赔的新手活动", at: iso(5), review: "rejected" },
    ...tasks.filter((t) => t.status === "blocked").slice(0, 6).map((t, k) => ({
      id: `B${String(k + 4).padStart(4, "0")}`, ruleId: "R-CONSENT-IM", taskId: t.id, customerId: t.customerId,
      excerpt: t.content, at: t.createdAt, review: "none" as const,
    })),
  ];

  const billingParams: BillingParams = { ...DEFAULT_BILLING };
  const bills: Bill[] = [
    { id: "BILL-2026-10", client: DEMO_CLIENT, period: "2026-10", baseFee: 3000, incrementalKyc: 74, feePerUser: 12, performanceFee: 888, monthlyCap: 1500, capApplied: false, total: 3888, status: "confirmed", reconciliation: "matched", createdAt: iso(32) },
    { id: "BILL-2026-11", client: DEMO_CLIENT, period: "2026-11", baseFee: 3000, incrementalKyc: 131, feePerUser: 12, performanceFee: 1500, monthlyCap: 1500, capApplied: true, total: 4500, status: "issued", reconciliation: "pending", createdAt: iso(1) },
  ];

  const integrations: Integration[] = [
    { id: "INT-USER", name: "用户主数据", source: "CEX User Service", kind: "rest", status: "connected",
      fieldMapping: [{ from: "uid", to: "id" }, { from: "reg_time", to: "registeredAt" }, { from: "country", to: "region" }],
      lastSyncAt: iso(0), masking: "on", customerStorage: true, errors: [],
      syncLogs: [{ id: "S1", at: iso(0), ok: true, rows: 480 }, { id: "S2", at: iso(1), ok: true, rows: 476 }] },
    { id: "INT-KYC", name: "KYC 状态回调", source: "KYC Vendor (Demo)", kind: "webhook", status: "connected",
      fieldMapping: [{ from: "status", to: "kycStatus" }, { from: "reason", to: "kycRejectReason" }],
      lastSyncAt: iso(0), masking: "on", customerStorage: true, errors: [], syncLogs: [{ id: "S1", at: iso(0), ok: true, rows: 32 }] },
    { id: "INT-TRADE", name: "交易聚合数据", source: "Data Warehouse", kind: "s3", status: "connected",
      fieldMapping: [{ from: "trade_cnt", to: "tradeCount" }, { from: "symbols", to: "tradeSymbols" }],
      lastSyncAt: iso(1), masking: "on", customerStorage: true, errors: [], syncLogs: [{ id: "S1", at: iso(1), ok: true, rows: 211 }] },
    { id: "INT-EVENT", name: "行为事件流", source: "Event Bus", kind: "kafka", status: "error",
      fieldMapping: [{ from: "event", to: "timeline.type" }], lastSyncAt: iso(2), masking: "on", customerStorage: false,
      errors: [{ at: iso(2), message: "consumer_timeout" }], syncLogs: [{ id: "S1", at: iso(2), ok: false, rows: 0 }] },
    { id: "INT-IM", name: "IM 授权同步", source: "IM Gateway (Demo)", kind: "rest", status: "disconnected",
      fieldMapping: [{ from: "opt_in", to: "consent.im" }], masking: "off", customerStorage: false, errors: [], syncLogs: [] },
  ];

  const audit: AuditLog[] = [
    { id: "A00003", actor: "System", action: "syncIntegration", module: "/integrations", at: iso(0), result: "success", detail: "INT-USER · 480 rows" },
    { id: "A00002", actor: "Ops-Amy", action: "reviewBlock", module: "/compliance", at: iso(3), result: "success", before: "pending", after: "rejected", detail: "B0002" },
    { id: "A00001", actor: "Growth Lead", action: "updateBillingParams", module: "/billing", at: iso(30), result: "success", detail: "3000 / 12 / 1500 (Demo)" },
  ];

  const issues: PendingIssue[] = [
    { id: "I1", severity: "high", titleKey: "issue.handoff", resolved: false },
    { id: "I2", severity: "high", titleKey: "issue.contentBlocked", resolved: false },
    { id: "I3", severity: "medium", titleKey: "issue.emailBounce", resolved: false },
    { id: "I4", severity: "medium", titleKey: "issue.consentMissing", resolved: false },
    { id: "I5", severity: "low", titleKey: "issue.capNear", resolved: false },
  ];

  return {
    version: SCHEMA_VERSION, seq: 1000,
    customers, agents, tasks, decisions, conversations, strategies, channels, experiments,
    rules, blocks, billingParams, bills, audit, integrations, issues,
  };
}

export type DemoState = ReturnType<typeof seedData>;
