import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from "react";
import { DEMO_TODAY, seedData } from "./mock/seed";
import type { Customer, LifecycleStage } from "./mock/types";
import { computeBilling } from "./billing";

type State = ReturnType<typeof seedData>;
type Action =
  | { type: "passKyc"; customerId: string }
  | { type: "resolveIssue"; id: string }
  | { type: "hydrate"; state: State }
  | { type: "reset" };

const KEY = "lifecycle-agent-demo-v2";

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "hydrate":
      return action.state;
    case "reset":
      return seedData();
    case "resolveIssue":
      return { ...state, issues: state.issues.map((i) => (i.id === action.id ? { ...i, resolved: true } : i)) };
    case "passKyc": {
      const at = new Date().toISOString();
      return {
        ...state,
        customers: state.customers.map((c) =>
          c.id === action.customerId && (c.stage === "registered_no_kyc" || c.stage === "kyc_rejected")
            ? { ...c, stage: "kyc_passed_no_deposit", timeline: [...c.timeline, { id: `${c.id}-p${at}`, at, type: "kyc_pass", note: "kyc_pass" }] }
            : c,
        ),
        tasks: state.tasks.map((t) => (t.customerId === action.customerId && t.agent === "kyc" ? { ...t, status: "completed" } : t)),
      };
    }
  }
}

const KYC_DONE: LifecycleStage[] = ["kyc_passed_no_deposit", "deposited_no_trade", "active"];

export function computeMetrics(s: State) {
  const by = (st: LifecycleStage) => s.customers.filter((c) => c.stage === st).length;
  const cohort = s.customers.filter((c) => c.kycCohort);
  const grp = (k: Customer["experimentGroup"]) => {
    const users = cohort.filter((c) => c.experimentGroup === k);
    const conv = users.filter((c) => KYC_DONE.includes(c.stage)).length;
    return { users: users.length, conversions: conv, rate: users.length ? conv / users.length : 0 };
  };
  const treatment = grp("treatment");
  const control = grp("control");
  const incremental = Math.max(0, Math.round(treatment.conversions - treatment.users * control.rate));
  const kycTotal = cohort.length;
  const kycPassed = treatment.conversions + control.conversions;
  const finished = s.tasks.filter((t) => t.status === "succeeded" || t.status === "completed" || t.status === "failed").length;
  const ok = s.tasks.filter((t) => t.status === "succeeded" || t.status === "completed").length;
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
    billing: computeBilling(incremental),
  };
}

export type Metrics = ReturnType<typeof computeMetrics>;

const Ctx = createContext<{ state: State; metrics: Metrics; dispatch: (a: Action) => void; today: Date } | null>(null);

export function DemoStoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, seedData);
  useEffect(() => {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      try { dispatch({ type: "hydrate", state: JSON.parse(raw) as State }); } catch { /* ignore corrupt demo state */ }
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
