// Derived user-center views. Everything is computed from the unified store, never stored separately.
import type { DemoState } from "./mock/seed";
import type { Customer, LifecycleEvent } from "./mock/types";

const DAY = 86400000;
export const daysSince = (iso: string, today: Date) => Math.max(0, Math.floor((today.getTime() - new Date(iso).getTime()) / DAY));

/** Seven-step visual lifecycle used by the user center. */
export const BUCKETS = ["registered", "kyc_incomplete", "kyc_passed", "first_deposit", "first_trade", "active_trading", "dormant"] as const;
export type Bucket = (typeof BUCKETS)[number];
/** Users with more trades than this count as "active trading" rather than "first trade". */
export const ACTIVE_TRADES = 5;

export function bucketOf(u: Customer): Bucket {
  switch (u.stage) {
    case "registered_no_kyc":
      return u.kycStatus === "not_submitted" && !u.timeline.some((e) => e.type === "kyc_enter") ? "registered" : "kyc_incomplete";
    case "kyc_rejected": return "kyc_incomplete";
    case "kyc_passed_no_deposit": return "kyc_passed";
    case "deposited_no_trade": return "first_deposit";
    case "active": return u.tradeCount > ACTIVE_TRADES ? "active_trading" : "first_trade";
    case "dormant": return "dormant";
  }
}

const ENTER: Record<Bucket, LifecycleEvent["type"][]> = {
  registered: ["register"],
  kyc_incomplete: ["kyc_enter", "kyc_submit", "kyc_reject", "kyc_resubmit"],
  kyc_passed: ["kyc_pass"],
  first_deposit: ["deposit"],
  first_trade: ["trade", "reactivate"],
  active_trading: ["trade", "reactivate"],
  dormant: ["dormant"],
};

/** When the user entered their current lifecycle bucket (latest matching event, else registration). */
export function bucketEnteredAt(u: Customer): string {
  const types = ENTER[bucketOf(u)];
  const hits = u.timeline.filter((e) => types.includes(e.type)).sort((a, b) => a.at.localeCompare(b.at));
  const b = bucketOf(u);
  // Active trading starts at the first trade; the other buckets start at their latest entry event.
  const e = b === "active_trading" ? hits[0] : hits.at(-1);
  return e?.at ?? u.registeredAt;
}

export function lifecycleStats(customers: Customer[], today: Date) {
  const total = customers.length;
  const idx = (u: Customer) => BUCKETS.indexOf(bucketOf(u));
  return BUCKETS.map((b, i) => {
    const inB = customers.filter((u) => bucketOf(u) === b);
    // Dormant users have passed through every earlier step.
    const reached = b === "dormant" ? inB.length : customers.filter((u) => idx(u) >= i).length;
    const next = i < BUCKETS.length - 2 ? customers.filter((u) => idx(u) >= i + 1).length : null;
    const avgDays = inB.length ? Math.round(inB.reduce((n, u) => n + daysSince(bucketEnteredAt(u), today), 0) / inB.length) : 0;
    return {
      bucket: b, count: inB.length, share: total ? inB.length / total : 0, reached,
      conversion: next === null || !reached ? null : next / reached,
      lost: next === null ? null : reached - next,
      avgDays,
    };
  });
}

/** Tags computed from user data. */
export function autoTags(u: Customer, today: Date): string[] {
  const t: string[] = [];
  if (daysSince(u.registeredAt, today) <= 14) t.push("new");
  if (u.kycStatus !== "passed") t.push("kyc_incomplete");
  if (u.stage === "kyc_rejected") t.push("kyc_rejected_resubmit");
  if (u.kycStatus === "passed") t.push("kyc_passed");
  if (u.kycStatus === "passed" && !u.firstDepositDone) t.push("no_deposit");
  if (u.stage === "deposited_no_trade") t.push("deposited_no_trade");
  if (u.stage === "active") t.push("active_trader");
  if (u.stage === "dormant") {
    const d = daysSince(u.lastLoginAt, today);
    t.push(d >= 365 ? "dormant_12m" : d >= 180 ? "dormant_6m" : "dormant_3m");
  }
  return t;
}

export const allTags = (u: Customer, today: Date) => [...autoTags(u, today), ...u.tags];

const LEVEL_W = { VIP0: 0, VIP1: 15, VIP2: 40, VIP3: 60 } as const;
export function valueScore(u: Customer) {
  return u.tradeCount + LEVEL_W[u.level] + u.tradeSymbols.length * 5;
}
export function valueTier(u: Customer): "high" | "medium" | "low" {
  const s = valueScore(u);
  return s >= 80 ? "high" : s >= 25 ? "medium" : "low";
}
export function activityLevel(u: Customer): "high" | "medium" | "low" | "none" {
  return u.tradeCount > 60 ? "high" : u.tradeCount > 15 ? "medium" : u.tradeCount > 0 ? "low" : "none";
}

export function latestIntent(s: DemoState, id: string) {
  return s.conversations.filter((v) => v.customerId === id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]?.intentLevel ?? "unknown";
}

export function isHighIntent(s: DemoState, u: Customer) {
  return u.tags.includes("kyc_high_intent") || latestIntent(s, u.id) === "high";
}

/** Operations priority: P1 for high value / high intent / waiting for a human, P2 for unfinished KYC or medium value. */
export function priority(s: DemoState, u: Customer): "P1" | "P2" | "P3" {
  if (u.ops.status === "done") return "P3";
  if (valueTier(u) === "high" || isHighIntent(s, u) || (u.agentFollowUp === "handoff" && u.ops.status !== "taken")) return "P1";
  if (u.kycStatus !== "passed" || valueTier(u) === "medium") return "P2";
  return "P3";
}

export type OpsBucket = "pending" | "high_intent" | "await_takeover" | "taken" | "done";
export function opsBuckets(s: DemoState, u: Customer): OpsBucket[] {
  const r: OpsBucket[] = [];
  if (u.ops.status === "pending") r.push("pending");
  if (isHighIntent(s, u) && u.ops.status !== "done") r.push("high_intent");
  if (u.ops.status !== "taken" && u.ops.status !== "done" && (u.agentFollowUp === "handoff" || u.tags.includes("needs_review"))) r.push("await_takeover");
  if (u.ops.status === "taken") r.push("taken");
  if (u.ops.status === "done") r.push("done");
  return r;
}

export function eventSource(type: LifecycleEvent["type"]): "user" | "agent" | "kyc_vendor" | "compliance" | "ops" | "system" {
  switch (type) {
    case "kyc_pass": case "kyc_reject": return "kyc_vendor";
    case "agent_touch": case "agent_identify": return "agent";
    case "compliance_block": return "compliance";
    case "handoff": case "ops_note": case "profile_edit": return "ops";
    case "dormant": case "reactivate": return "system";
    default: return "user";
  }
}

/** Display event kind; first trade and later trades are separate kinds. */
export function eventKind(e: LifecycleEvent, u: Customer): string {
  if (e.type !== "trade") return e.type;
  const first = u.timeline.filter((x) => x.type === "trade").sort((a, b) => a.at.localeCompare(b.at))[0];
  return first?.id === e.id ? "first_trade" : "follow_trade";
}

export const EVENT_KINDS = [
  "register", "login", "kyc_enter", "kyc_submit", "kyc_reject", "kyc_resubmit", "kyc_pass", "deposit", "first_trade", "follow_trade",
  "agent_identify", "agent_touch", "reply", "compliance_block", "handoff", "dormant", "reactivate", "consent_change", "ops_note", "profile_edit",
] as const;

export function consentSince(u: Customer, ch: "in_app" | "email" | "im") {
  const log = u.consentLog.filter((x) => x.channel === ch);
  const grant = [...log].reverse().find((x) => x.granted);
  const revoke = [...log].reverse().find((x) => !x.granted);
  return { grantedAt: grant?.at, revokedAt: revoke && (!grant || revoke.at >= grant.at) ? revoke.at : undefined };
}
