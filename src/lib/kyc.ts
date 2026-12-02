// Derived KYC-agent views. Computed from the unified store, never stored separately.
import type { DemoState } from "./mock/seed";
import type { AgentTask, Customer, KycBlocker } from "./mock/types";
import { daysSince } from "./customers";
import { computeBilling } from "./billing";

export const KYC_BLOCKERS: KycBlocker[] = ["materials", "address", "rejected", "process", "trust", "stalled"];
export const INTENTS = ["high", "medium", "low", "review"] as const;
export type Intent = (typeof INTENTS)[number];
export const POOL_STATUSES = ["to_identify", "to_guide", "following", "waiting_reply", "waiting_materials", "passed", "human", "blocked"] as const;
export type PoolStatus = (typeof POOL_STATUSES)[number];
/** Days without KYC activity after which a user counts as stalled. */
export const STALL_DAYS = 14;

const lastActivity = (u: Customer) => u.timeline.reduce((m, e) => (e.at > m ? e.at : m), u.registeredAt);
export const stalledDays = (u: Customer, today: Date) => daysSince(lastActivity(u), today);

/** Rule-based business guess at why KYC is not done. Not an identity or AML verdict. */
export function inferKycBlocker(u: Customer, today: Date): KycBlocker {
  if (u.stage === "kyc_rejected") return "rejected";
  switch (u.blocker) {
    case "trust": return "trust";
    case "operation": return "process";
    case "documents": return Number(u.id.slice(-1)) % 2 ? "address" : "materials";
    case "complex": return "address";
    case "channel": return "stalled";
    default: return stalledDays(u, today) > STALL_DAYS ? "stalled" : "process";
  }
}

export const kycBlockerOf = (u: Customer, today: Date): KycBlocker => u.kycBlocker ?? inferKycBlocker(u, today);
export const kycDone = (u: Customer) => u.kycStatus === "passed";

export function intentOf(u: Customer): Intent {
  if (u.tags.includes("needs_review") || u.blocker === "complex") return "review";
  if (u.tags.includes("kyc_high_intent") || u.kycStatus === "pending_review" || u.kycStatus === "rejected") return "high";
  if (u.timeline.some((e) => e.type === "kyc_enter")) return "medium";
  return "low";
}

/** Current step of the KYC flow. */
export function flowNode(u: Customer): "not_started" | "entered" | "submitted" | "rejected" | "passed" {
  if (u.kycStatus === "passed") return "passed";
  if (u.kycStatus === "rejected") return "rejected";
  if (u.kycStatus === "pending_review") return "submitted";
  return u.timeline.some((e) => e.type === "kyc_enter") ? "entered" : "not_started";
}

/** Strategy the agent would pick for this user (ids of the preset strategies A–F). */
export function kycStrategyFor(u: Customer, today: Date): string {
  const b = kycBlockerOf(u, today);
  if (b === "rejected") return "ST-KYC-D";
  if (u.tags.includes("kyc_high_intent")) return "ST-KYC-E";
  if (b === "stalled") return "ST-KYC-F";
  if (b === "materials" || b === "address") return "ST-KYC-C";
  if (b === "process" && u.timeline.some((e) => e.type === "kyc_enter")) return "ST-KYC-B";
  return "ST-KYC-A";
}

export const kycTasksOf = (s: DemoState, id: string) => s.tasks.filter((t) => t.customerId === id && t.agent === "kyc").sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
export const latestKycTask = (s: DemoState, id: string): AgentTask | undefined => kycTasksOf(s, id)[0];
export const kycConvsOf = (s: DemoState, id: string) => s.conversations.filter((v) => v.customerId === id && v.agentId === "AG-KYC").sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

/** Users the KYC agent works on: the KYC experiment population plus anyone with a KYC task. */
export function kycPool(s: DemoState) {
  const withTask = new Set(s.tasks.filter((t) => t.agent === "kyc").map((t) => t.customerId));
  return s.customers.filter((u) => u.kycCohort || withTask.has(u.id));
}

export function poolStatus(s: DemoState, u: Customer): PoolStatus {
  if (kycDone(u)) return "passed";
  const t = latestKycTask(s, u.id);
  if (t?.status === "blocked") return "blocked";
  if (u.ops.status === "taken" || u.agentFollowUp === "handoff" || t?.status === "handoff") return "human";
  if (t && u.kycStatus === "rejected" && t.status === "completed") return "waiting_materials";
  if (kycConvsOf(s, u.id)[0]?.status === "waiting_user") return "waiting_reply";
  if (t && t.status !== "cancelled") return "following";
  return u.kycIdentifiedAt ? "to_guide" : "to_identify";
}

export function lastInteraction(s: DemoState, u: Customer) {
  const c = kycConvsOf(s, u.id)[0]?.updatedAt;
  const t = latestKycTask(s, u.id)?.createdAt;
  return [c, t].filter((x): x is string => !!x).sort().at(-1);
}

const passAt = (u: Customer) => u.timeline.find((e) => e.type === "kyc_pass")?.at;
const dayKey = (iso: string) => iso.slice(0, 10);

/** Average registration → KYC pass time, in days, for passed users of a population. */
export function avgPassDays(users: Customer[]) {
  const d = users.flatMap((u) => { const p = passAt(u); return p ? [(new Date(p).getTime() - new Date(u.registeredAt).getTime()) / 86400000] : []; });
  return d.length ? d.reduce((a, b) => a + b, 0) / d.length : 0;
}

export function kycOverview(s: DemoState, today: Date) {
  const pool = kycPool(s);
  const tasks = s.tasks.filter((t) => t.agent === "kyc");
  const st = (k: PoolStatus) => pool.filter((u) => poolStatus(s, u) === k).length;
  const tk = dayKey(today.toISOString());
  const handoff = tasks.filter((t) => t.status === "handoff" || t.handoff).length;
  return {
    pool,
    pending: pool.filter((u) => !kycDone(u)).length,
    following: st("following") + st("waiting_reply") + st("waiting_materials"),
    todayGuided: new Set(tasks.filter((t) => dayKey(t.createdAt) >= tk).map((t) => t.customerId)).size,
    autoRate: tasks.length ? (tasks.length - handoff) / tasks.length : 0,
    handoffRate: tasks.length ? handoff / tasks.length : 0,
    avgDays: avgPassDays(pool),
    status: Object.fromEntries(POOL_STATUSES.map((k) => [k, st(k)])) as Record<PoolStatus, number>,
    agents: {
      running: s.agents.filter((a) => a.status === "running").length,
      today: tasks.filter((t) => dayKey(t.createdAt) >= tk).length,
      completed: tasks.filter((t) => t.status === "completed").length,
      blocked: tasks.filter((t) => t.status === "blocked").length,
      failed: tasks.filter((t) => t.status === "failed").length,
      handoff: tasks.filter((t) => t.status === "handoff").length,
    },
  };
}

/** Per-day (or per-week for 90 days) KYC trend from timeline events and tasks. */
export function kycTrend(s: DemoState, today: Date, days: 7 | 30 | 90) {
  const pool = kycPool(s);
  const step = days === 90 ? 7 : 1;
  const n = Math.ceil(days / step);
  const tUsers = pool.filter((u) => u.experimentGroup === "treatment").length;
  const cUsers = pool.filter((u) => u.experimentGroup === "control").length;
  const ratio = cUsers ? tUsers / cUsers : 0;
  const end = new Date(dayKey(today.toISOString()) + "T00:00:00Z").getTime() + 86400000;
  const idx = (iso: string) => { const d = Math.floor((end - new Date(iso).getTime()) / 86400000); return d < 0 || d >= days ? -1 : n - 1 - Math.floor(d / step); };
  const rows = Array.from({ length: n }, (_, i) => ({ label: new Date(end - (n - i) * step * 86400000).toISOString().slice(5, 10), guided: 0, submitted: 0, passed: 0, tPass: 0, cPass: 0, incremental: 0 }));
  for (const t of s.tasks) if (t.agent === "kyc") { const i = idx(t.createdAt); if (i >= 0) rows[i]!.guided++; }
  for (const u of pool) for (const e of u.timeline) {
    const i = idx(e.at); if (i < 0) continue;
    const r = rows[i]!;
    if (e.type === "kyc_submit" || e.type === "kyc_resubmit") r.submitted++;
    if (e.type === "kyc_pass") { r.passed++; if (u.experimentGroup === "treatment") r.tPass++; else r.cPass++; }
  }
  for (const r of rows) r.incremental = Math.max(0, Math.round(r.tPass - r.cPass * ratio));
  return rows;
}

type Perf = { key: string; users: number; passed: number; rate: number; guided: number; guidedPassed: number; guidedRate: number; avgStall: number };
function perf(key: string, users: Customer[], s: DemoState, today: Date): Perf {
  const guided = users.filter((u) => s.tasks.some((t) => t.customerId === u.id && t.agent === "kyc"));
  const passed = users.filter(kycDone).length;
  const gp = guided.filter(kycDone).length;
  const open = users.filter((u) => !kycDone(u));
  return { key, users: users.length, passed, rate: users.length ? passed / users.length : 0, guided: guided.length, guidedPassed: gp, guidedRate: guided.length ? gp / guided.length : 0,
    avgStall: open.length ? Math.round(open.reduce((n, u) => n + stalledDays(u, today), 0) / open.length) : 0 };
}

/** Blocker of a user for analysis: current blocker, or the one recorded before they passed. */
const blockerForAnalysis = (u: Customer, today: Date) => kycBlockerOf(u, today);

export function blockerStats(s: DemoState, today: Date) {
  const pool = kycPool(s).filter((u) => u.kycBlocker || !kycDone(u));
  return KYC_BLOCKERS.map((b) => ({ ...perf(b, pool.filter((u) => blockerForAnalysis(u, today) === b), s, today), share: 0 }))
    .map((x, _, all) => ({ ...x, share: all.reduce((n, y) => n + y.users, 0) ? x.users / all.reduce((n, y) => n + y.users, 0) : 0 }));
}

export function intentStats(s: DemoState) {
  const open = kycPool(s).filter((u) => !kycDone(u));
  return INTENTS.map((k) => ({ key: k, users: open.filter((u) => intentOf(u) === k).length }));
}

export function strategyStats(s: DemoState, today: Date) {
  const pool = kycPool(s);
  return s.strategies.filter((x) => x.agentId === "AG-KYC").map((st) => {
    const ids = new Set(s.tasks.filter((t) => t.agent === "kyc" && t.strategyId === st.id).map((t) => t.customerId));
    const users = pool.filter((u) => ids.has(u.id));
    return { ...perf(st.id, users, s, today), tasks: s.tasks.filter((t) => t.strategyId === st.id).length };
  });
}

export function channelStats(s: DemoState, today: Date) {
  const pool = kycPool(s);
  return (["in_app", "email", "im"] as const).map((ch) => {
    const ids = new Set(s.tasks.filter((t) => t.agent === "kyc" && t.channel === ch).map((t) => t.customerId));
    const tasks = s.tasks.filter((t) => t.agent === "kyc" && t.channel === ch);
    return { ...perf(ch, pool.filter((u) => ids.has(u.id)), s, today), tasks: tasks.length, blocked: tasks.filter((t) => t.status === "blocked").length };
  });
}

/** Cost per incremental KYC user, from the editable billing params. */
export function kycCost(s: DemoState, incremental: number, guided: number) {
  const b = computeBilling(incremental, s.billingParams);
  return { ...b, perIncremental: incremental ? b.total / incremental : 0, perGuided: guided ? b.total / guided : 0 };
}

/** Rows for a CSV export of the task pool (Demo data). */
export function toCsv(rows: (string | number)[][]) {
  return rows.map((r) => r.map((v) => { const x = String(v); return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; }).join(",")).join("\n");
}
