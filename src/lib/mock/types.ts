// Unified Demo data model. Every page reads from the same store (src/lib/store.tsx).
// All people, exchanges, prices and results here are fictitious Demo data.
export type LifecycleStage =
  | "registered_no_kyc"
  | "kyc_rejected"
  | "kyc_passed_no_deposit"
  | "deposited_no_trade"
  | "active"
  | "dormant";

export type Channel = "in_app" | "email" | "im" | "sms";
export type GroupKind = "treatment" | "control";
export type AgentKind = "kyc" | "deposit" | "reactivation";
export type KycStatus = "not_submitted" | "pending_review" | "rejected" | "passed";
export type Blocker = "documents" | "operation" | "channel" | "trust" | "complex";
/** KYC-specific blocker shown by the KYC agent. A business aid, never an identity / AML verdict. */
export type KycBlocker = "materials" | "address" | "rejected" | "process" | "trust" | "stalled";

export interface LifecycleEvent {
  id: string;
  at: string; // ISO date
  type:
    | "register" | "kyc_submit" | "kyc_reject" | "kyc_pass" | "kyc_resubmit" | "deposit" | "trade"
    | "agent_touch" | "reply" | "dormant" | "reactivate" | "handoff" | "profile_edit"
    | "login" | "kyc_enter" | "compliance_block" | "consent_change" | "ops_note" | "agent_identify";
  note: string;
  /** Related agent task, when the event came from one. */
  taskId?: string;
}

export type ConsentChannel = "in_app" | "email" | "im";
export interface ConsentRecord { channel: ConsentChannel; granted: boolean; at: string }

export interface OpsRecord {
  id: string;
  at: string;
  kind: "assign" | "note" | "take_over" | "handled" | "pending";
  owner: string;
  text: string;
}

/** Tag definition. `auto` tags are computed from user data and cannot be attached by hand. */
export interface TagDef {
  id: string;
  zh: string;
  en: string;
  color: "blue" | "green" | "amber" | "red" | "slate" | "violet";
  auto: boolean;
  preset: boolean;
}

export interface Customer {
  id: string;
  /** Simulated nickname; never a real identity. */
  maskedName: string;
  maskedEmail: string;
  region: string;
  registeredAt: string;
  level: "VIP0" | "VIP1" | "VIP2" | "VIP3";
  stage: LifecycleStage;
  kycStatus: KycStatus;
  kycRejectReason?: "blurry_document" | "name_mismatch" | "expired_document" | "selfie_failed";
  depositStatus: "none" | "pending" | "deposited";
  firstDepositDone: boolean;
  firstTradeDone: boolean;
  lastLoginAt: string;
  lastTradeAt?: string;
  tradeCount: number;
  tradeSymbols: string[]; // aggregated
  holdings: { asset: string; pct: number }[]; // aggregated structure, no balances
  blocker?: Blocker;
  experimentGroup: GroupKind;
  imAuthorized: boolean;
  consent: { in_app: boolean; email: boolean; im: boolean };
  /** Grant / revoke history per channel (latest last). */
  consentLog: ConsentRecord[];
  /** Manually attached tag ids; auto tags are derived (src/lib/customers.ts). */
  tags: string[];
  /** Human operations follow-up. */
  ops: { status: "none" | "pending" | "taken" | "done"; history: OpsRecord[] };
  agentFollowUp: "none" | "following" | "handoff" | "done";
  owner: string; // human operator
  /** Member of the KYC conversion experiment population (EXP-001). */
  kycCohort: boolean;
  /** KYC blocker as identified by the agent (or corrected by a human). */
  kycBlocker?: KycBlocker;
  kycBlockerManual?: boolean;
  /** When the KYC agent identified this user's state; absent = not identified yet. */
  kycIdentifiedAt?: string;
  timeline: LifecycleEvent[];
}

export type LifecycleState = { stage: LifecycleStage; count: number };

export interface Agent {
  id: string;
  name: string;
  kind: AgentKind;
  module: "/kyc-agent" | "/deposit-agent" | "/reactivation-agent";
  status: "running" | "paused";
  version: string;
  config: { maxTouchesPer72h: number; autoHandoffOnComplex: boolean; preferredChannel: Channel; tone: "formal" | "friendly" };
  runs: number;
  successes: number;
  failures: number;
  handoffs: number;
  lastRunAt: string;
  createdAt: string;
}

export type TaskStatus = "queued" | "running" | "completed" | "failed" | "blocked" | "handoff" | "cancelled";

export interface AgentTask {
  id: string;
  customerId: string;
  agentId: string;
  agent: AgentKind;
  type: "kyc_guide" | "kyc_resubmit" | "deposit_guide" | "trade_education" | "reactivation";
  triggerReason: string;
  userStage: LifecycleStage;
  strategyId: string;
  channel: Channel;
  content: string;
  status: TaskStatus;
  createdAt: string;
  executedAt?: string;
  result?: "converted" | "delivered" | "no_response" | "blocked";
  handoff: boolean;
  failReason?: "channel_error" | "consent_revoked" | "rate_limited" | "compliance_block";
  title: string;
  /** Paused by an operator; paused tasks are not executed until resumed. */
  paused?: boolean;
}

export interface AgentDecision {
  id: string;
  customerId: string;
  taskId: string;
  strategy: string;
  reason: string;
  blockedByRule?: string;
  approved: boolean;
}

export interface ConversationMessage {
  id: string;
  from: "agent" | "user" | "human";
  text: string;
  at: string;
  /** English rendering of Demo content, when available. */
  textEn?: string;
  status?: "sent" | "delivered" | "read" | "blocked";
  /** Template, strategy or event that produced the message. */
  source?: string;
}

export interface Conversation {
  id: string;
  customerId: string;
  agentId: string;
  taskId?: string;
  channel: Channel;
  messages: ConversationMessage[];
  intent?: "ask_documents" | "ask_fees" | "ask_safety" | "want_deposit" | "not_interested";
  intentLevel: "high" | "medium" | "low" | "unknown";
  detectedBlocker?: Blocker;
  status: "open" | "waiting_user" | "handoff" | "closed";
  needsHandoff: boolean;
  startedAt: string;
  updatedAt: string;
}

export interface Strategy {
  id: string;
  name: string;
  agentId: string;
  audience: string;
  trigger: string;
  rationale: string;
  action: string;
  priority: number;
  channels: Channel[];
  frequencyLimit: string;
  enabled: boolean;
  goal: string;
  description?: string;
  content?: string;
  maxTouches?: number;
  cooldownHours?: number;
  needsReview?: boolean;
  /** System preset; cannot be deleted. */
  preset?: boolean;
  /** English copy of preset text; dropped once an operator edits the strategy. */
  en?: { name: string; description: string; audience: string; trigger: string; content: string };
}

export type KnowledgeCategory =
  | "kyc_flow" | "id_docs" | "address_docs" | "reject_reasons" | "resubmit" | "progress" | "pre_deposit" | "faq" | "compliance_copy";

export interface KnowledgeItem {
  id: string;
  title: string;
  category: KnowledgeCategory;
  scenario: string;
  body: string;
  lang: "zh" | "en";
  status: "enabled" | "disabled";
  updatedAt: string;
  uses: number;
  preset: boolean;
}

export type TemplateKind = "first_guide" | "interrupt" | "materials" | "address" | "reject" | "resubmit" | "complete";
export interface GuideTemplate { id: TemplateKind; zh: string; en: string; uses: number; updatedAt: string }

export interface ChannelConfig {
  id: Channel;
  connection: "connected" | "disconnected" | "error" | "reserved";
  authorization: "valid" | "expired" | "not_required";
  sent: number;
  succeeded: number;
  failed: number;
  rateLimitPerDay: number;
  sentToday: number;
  lastRunAt?: string;
}

/** Backwards-compatible alias for the older message type. */
export interface ChannelMessage {
  id: string;
  taskId: string;
  channel: Channel;
  status: "sent" | "failed" | "replied";
  at: string;
}

export interface ExperimentGroup {
  kind: GroupKind;
  ratio: number;
  users: number;
  exposed: number;
  conversions: number;
}

export interface Experiment {
  id: string;
  name: string;
  goal: "kyc_pass" | "first_deposit" | "reactivation";
  type: "ab" | "holdout";
  status: "running" | "paused" | "completed" | "draft";
  holdoutPct: number;
  /** EXP-001 derives its numbers from customers; others keep simulated counts. */
  derived: boolean;
  groups: [ExperimentGroup, ExperimentGroup];
  startAt: string;
  endAt?: string;
  reportAt?: string;
}

export type RuleKind =
  | "consent" | "frequency" | "quiet_period" | "content" | "investment_advice" | "return_promise" | "manual_review" | "masking";

export interface ComplianceRule {
  id: string;
  name: string;
  kind: RuleKind;
  enabled: boolean;
  hits: number;
  /** Keywords for content rules; limits for frequency. Simulated. */
  pattern?: string;
}

export interface BlockRecord {
  id: string;
  ruleId: string;
  taskId?: string;
  customerId?: string;
  excerpt: string;
  at: string;
  review: "pending" | "approved" | "rejected" | "none";
}

export interface BillingParams {
  baseFee: number;
  kycFeePerIncremental: number;
  monthlyCap: number;
}

export interface Bill {
  id: string;
  client: string;
  period: string; // YYYY-MM
  baseFee: number;
  incrementalKyc: number;
  feePerUser: number;
  performanceFee: number;
  monthlyCap: number;
  capApplied: boolean;
  total: number;
  status: "draft" | "issued" | "confirmed";
  reconciliation: "pending" | "matched" | "mismatch";
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actor: string;
  action: string; // engine action type
  module: string; // nav path
  customerId?: string | undefined;
  taskId?: string | undefined;
  before?: string | undefined;
  after?: string | undefined;
  at: string;
  result: "success" | "failed" | "blocked";
  detail: string;
}

export interface Integration {
  id: string;
  name: string;
  source: string;
  kind: "rest" | "webhook" | "s3" | "kafka";
  status: "connected" | "disconnected" | "error";
  fieldMapping: { from: string; to: string }[];
  lastSyncAt?: string;
  masking: "on" | "off";
  customerStorage: boolean;
  errors: { at: string; message: string }[];
  syncLogs: { id: string; at: string; ok: boolean; rows: number }[];
}

export interface Attribution {
  experimentId: string;
  incrementalConversions: number;
  liftPct: number;
}

export interface PendingIssue {
  id: string;
  severity: "high" | "medium" | "low";
  titleKey: string;
  customerId?: string;
  resolved: boolean;
}
