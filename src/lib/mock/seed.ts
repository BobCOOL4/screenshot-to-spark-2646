import type {
  AgentDecision, AgentTask, Channel, ComplianceRule, Customer, Experiment,
  LifecycleEvent, LifecycleStage, PendingIssue,
} from "./types";

// Deterministic PRNG so SSR and client render identical Demo data.
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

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

export const DEMO_TODAY = new Date("2026-12-02T08:00:00Z");
const day = 86400000;
const iso = (offsetDays: number) => new Date(DEMO_TODAY.getTime() - offsetDays * day).toISOString();

export function seedData() {
  const r = rng(20261202);
  const customers: Customer[] = [];
  const tasks: AgentTask[] = [];
  const decisions: AgentDecision[] = [];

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
    const c: Customer = {
      id,
      maskedName: `${String.fromCharCode(65 + (i % 26))}***${String.fromCharCode(97 + ((i * 7) % 26))}`,
      maskedEmail: `${String.fromCharCode(97 + (i % 26))}***@${["gmail.com", "outlook.com", "proton.me"][i % 3]}`,
      region: REGIONS[i % REGIONS.length] ?? "SG",
      registeredAt: iso(regDays),
      stage,
      experimentGroup: r() < (stage === "kyc_passed_no_deposit" ? 0.87 : 0.78) ? "treatment" : "control",
      kycCohort: stage === "registered_no_kyc" || stage === "kyc_rejected" || (stage === "kyc_passed_no_deposit" && regDays < 45),
      imAuthorized: r() < 0.55,
      timeline,
      ...(blocker ? { blocker } : {}),
    };
    customers.push(c);

    if (needsAgent && c.experimentGroup === "treatment") {
      const agent = stage === "dormant" ? "reactivation" : stage === "kyc_passed_no_deposit" ? "deposit" : "kyc";
      const y = r();
      const status: AgentTask["status"] =
        blocker === "complex" ? "handoff" : y < 0.15 ? "queued" : y < 0.3 ? "running" : y < 0.9 ? "succeeded" : "failed";
      const channel = CHANNELS[Math.floor(r() * 3)] ?? "in_app";
      const createdOffset = Math.floor(r() * 30);
      const tid = `T${String(tasks.length + 1).padStart(5, "0")}`;
      tasks.push({ id: tid, customerId: id, agent, channel, status, createdAt: iso(createdOffset), title: `${agent}:${blocker ?? "none"}` });
      decisions.push({
        id: `D${tid.slice(1)}`, customerId: id, taskId: tid,
        strategy: `${agent}_${blocker}`, reason: `blocker_${blocker}`, approved: status !== "queued",
        ...(channel === "im" && !c.imAuthorized ? { blockedByRule: "R-CONSENT-IM" } : {}),
      });
      c.timeline.push({ id: `${id}-t`, at: iso(createdOffset), type: "agent_touch", note: channel });
    }
  }

  const experiments: Experiment[] = [
    { id: "EXP-001", name: "KYC 驳回补交引导 v2", goal: "kyc_pass", status: "running",
      groups: [{ kind: "treatment", ratio: 0.8, users: 0, conversions: 0 }, { kind: "control", ratio: 0.2, users: 0, conversions: 0 }] },
  ];

  const rules: ComplianceRule[] = [
    { id: "R-CONSENT-IM", name: "IM 渠道授权检查", kind: "consent", enabled: true, hits: 0 },
    { id: "R-FREQ-72H", name: "72 小时内最多 2 次触达", kind: "frequency", enabled: true, hits: 41 },
    { id: "R-QUIET", name: "当地 22:00—08:00 静默期", kind: "quiet_period", enabled: true, hits: 27 },
    { id: "R-NO-ADVICE", name: "禁止投资建议与收益承诺", kind: "content", enabled: true, hits: 9 },
  ];

  const issues: PendingIssue[] = [
    { id: "I1", severity: "high", titleKey: "issue.handoff", resolved: false },
    { id: "I2", severity: "high", titleKey: "issue.contentBlocked", resolved: false },
    { id: "I3", severity: "medium", titleKey: "issue.emailBounce", resolved: false },
    { id: "I4", severity: "medium", titleKey: "issue.consentMissing", resolved: false },
    { id: "I5", severity: "low", titleKey: "issue.capNear", resolved: false },
  ];

  return { customers, tasks, decisions, experiments, rules, issues };
}
