// Unified Demo data model. Every page reads from the same store (src/lib/store.tsx).
export type LifecycleStage =
  | "registered_no_kyc"
  | "kyc_rejected"
  | "kyc_passed_no_deposit"
  | "deposited_no_trade"
  | "active"
  | "dormant";

export type Channel = "in_app" | "email" | "im";
export type GroupKind = "treatment" | "control";

export interface LifecycleEvent {
  id: string;
  at: string; // ISO date
  type: "register" | "kyc_submit" | "kyc_reject" | "kyc_pass" | "deposit" | "trade" | "agent_touch" | "reply";
  note: string;
}

export interface Customer {
  id: string;
  maskedName: string;
  maskedEmail: string;
  region: string;
  registeredAt: string;
  stage: LifecycleStage;
  blocker?: "documents" | "operation" | "channel" | "trust" | "complex";
  experimentGroup: GroupKind;
  imAuthorized: boolean;
  /** Member of the KYC conversion experiment population (EXP-001). */
  kycCohort: boolean;
  timeline: LifecycleEvent[];
}

export type LifecycleState = { stage: LifecycleStage; count: number };

export interface AgentTask {
  id: string;
  customerId: string;
  agent: "kyc" | "deposit" | "reactivation";
  channel: Channel;
  status: "queued" | "running" | "succeeded" | "failed" | "handoff" | "completed";
  createdAt: string;
  title: string;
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
  conversions: number;
}

export interface Experiment {
  id: string;
  name: string;
  goal: "kyc_pass" | "first_deposit" | "reactivation";
  status: "running" | "completed" | "draft";
  groups: [ExperimentGroup, ExperimentGroup];
}

export interface ComplianceRule {
  id: string;
  name: string;
  kind: "consent" | "frequency" | "quiet_period" | "content";
  enabled: boolean;
  hits: number;
}

export interface Attribution {
  experimentId: string;
  incrementalConversions: number;
  liftPct: number;
}

export interface BillingRecord {
  id: string;
  month: string;
  baseFee: number;
  performanceFee: number;
  capApplied: boolean;
}

export interface PendingIssue {
  id: string;
  severity: "high" | "medium" | "low";
  titleKey: string;
  customerId?: string;
  resolved: boolean;
}
