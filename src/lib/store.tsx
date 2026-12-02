import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from "react";
import { DEMO_TODAY, SCHEMA_VERSION, seedData, type DemoState } from "./mock/seed";
import type { Customer, Experiment, LifecycleStage } from "./mock/types";
import { computeBilling } from "./billing";
import { reducer, type Action } from "./engine";

type State = DemoState;
export type { Action };

const KEY = "lifecycle-agent-demo-v5";

const KYC_DONE: LifecycleStage[] = ["kyc_passed_no_deposit", "deposited_no_trade", "active"];

/** Group numbers, conversion rates and lift for any experiment. EXP-001 is derived from customers. */
export function experimentStats(s: State, e: Experiment) {
  let tr: { users: number; exposed: number; conversions: number };
  let ct: { users: number; exposed: number; conversions: number };
  if (e.derived) {
    const cohort = s.customers.filter((c) => c.kycCohort);
    const grp = (k: Customer["experimentGroup"]) => {
      const users = cohort.filter((c) => c.experimentGroup === k);
      const exposed = k === "treatment" ? users.filter((c) => s.tasks.some((t) => t.customerId === c.id && t.agent === "kyc")).length : 0;
      return { users: users.length, exposed, conversions: users.filter((c) => KYC_DONE.includes(c.stage)).length };
    };
    tr = grp("treatment"); ct = grp("control");
  } else {
    tr = e.groups[0]; ct = e.groups[1];
  }
  const rate = (g: { users: number; conversions: number }) => (g.users ? g.conversions / g.users : 0);
  const treatment = { ...tr, rate: rate(tr) };
  const control = { ...ct, rate: rate(ct) };
  const absLift = treatment.rate - control.rate;
  const relLift = control.rate ? absLift / control.rate : 0;
  const incremental = Math.max(0, Math.round(treatment.conversions - treatment.users * control.rate));
  return { treatment, control, absLift, relLift, incremental };
}

export function computeMetrics(s: State) {
  const by = (st: LifecycleStage) => s.customers.filter((c) => c.stage === st).length;
  const exp1 = s.experiments.find((e) => e.id === "EXP-001");
  const ex = exp1 ? experimentStats(s, exp1) : null;
  const treatment = ex?.treatment ?? { users: 0, exposed: 0, conversions: 0, rate: 0 };
  const control = ex?.control ?? { users: 0, exposed: 0, conversions: 0, rate: 0 };
  const incremental = ex?.incremental ?? 0;
  const kycTotal = treatment.users + control.users;
  const kycPassed = treatment.conversions + control.conversions;
  const finished = s.tasks.filter((t) => t.status === "completed" || t.status === "failed").length;
  const ok = s.tasks.filter((t) => t.status === "completed").length;
  return {
    totalUsers: s.customers.length,
    stageCounts: {
      registered_no_kyc: by("registered_no_kyc"), kyc_rejected: by("kyc_rejected"),
      kyc_passed_no_deposit: by("kyc_passed_no_deposit"), deposited_no_trade: by("deposited_no_trade"),
      active: by("active"), dormant: by("dormant"),
    },
    pendingKyc: by("registered_no_kyc") + by("kyc_rejected"),
    kycPassRate: kycTotal ? kycPassed / kycTotal : 0,
    kycIncremental: incremental,
    firstDeposit: by("deposited_no_trade") + by("active"),
    firstTrade: by("active"),
    tasks: s.tasks.length,
    successRate: finished ? ok / finished : 0,
    handoffRate: s.tasks.length ? s.tasks.filter((t) => t.status === "handoff").length / s.tasks.length : 0,
    treatment, control,
    billing: computeBilling(incremental, s.billingParams),
  };
}

export type Metrics = ReturnType<typeof computeMetrics>;

const Ctx = createContext<{ state: State; metrics: Metrics; dispatch: (a: Action) => void; today: Date } | null>(null);

export function DemoStoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, seedData);
  useEffect(() => {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as State;
        if (parsed.version === SCHEMA_VERSION) dispatch({ type: "hydrate", state: parsed });
      } catch { /* ignore corrupt demo state */ }
    }
  }, []);
  useEffect(() => {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);
  const metrics = useMemo(() => computeMetrics(state), [state]);
  return <Ctx.Provider value={{ state, metrics, dispatch, today: DEMO_TODAY }}>{children}</Ctx.Provider>;
}

export function useDemoStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useDemoStore must be used inside DemoStoreProvider");
  return v;
}
