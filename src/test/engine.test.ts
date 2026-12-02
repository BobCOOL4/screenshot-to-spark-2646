import { describe, expect, it } from "vitest";
import { seedData } from "@/lib/mock/seed";
import { applyAction } from "@/lib/engine";
import { computeMetrics, experimentStats } from "@/lib/store";
import { computeBilling } from "@/lib/billing";

const at = "2026-12-02T09:00:00Z";

describe("business event engine", () => {
  it("KYC pass updates user, tasks, experiment, metrics, fee and audit together", () => {
    const s = seedData();
    const u = s.customers.find((c) => c.kycCohort && c.experimentGroup === "treatment" && c.stage === "registered_no_kyc" && s.tasks.some((t) => t.customerId === c.id))!;
    const before = computeMetrics(s);
    const n = applyAction(s, { type: "passKyc", customerId: u.id, at });
    const nu = n.customers.find((c) => c.id === u.id)!;
    expect(nu.kycStatus).toBe("passed");
    expect(nu.stage).toBe("kyc_passed_no_deposit");
    expect(nu.timeline.at(-1)?.type).toBe("kyc_pass");
    expect(n.tasks.filter((t) => t.customerId === u.id && t.agent === "kyc").every((t) => t.result === "converted")).toBe(true);
    const after = computeMetrics(n);
    expect(after.treatment.conversions).toBe(before.treatment.conversions + 1);
    expect(after.billing.performanceFee).toBe(computeBilling(after.kycIncremental, n.billingParams).performanceFee);
    expect(n.audit[0]?.action).toBe("passKyc");
    expect(n.audit[0]?.customerId).toBe(u.id);
  });

  it("invalid transitions fail and are still audited", () => {
    const s = seedData();
    const active = s.customers.find((c) => c.stage === "active")!;
    const n = applyAction(s, { type: "passKyc", customerId: active.id, at });
    expect(n.customers.find((c) => c.id === active.id)!.stage).toBe("active");
    expect(n.audit[0]?.result).toBe("failed");
  });

  it("billing params are configurable and drive the fee and cap", () => {
    const s = applyAction(seedData(), { type: "updateBillingParams", params: { kycFeePerIncremental: 20, monthlyCap: 100000 }, at });
    const m = computeMetrics(s);
    expect(m.billing.performanceFee).toBe(m.kycIncremental * 20);
    const capped = applyAction(s, { type: "simulateCap", at });
    expect(computeMetrics(capped).billing.capApplied).toBe(m.kycIncremental * 20 > 200);
  });

  it("content with a return promise is blocked by compliance", () => {
    const s = seedData();
    const n = applyAction(s, { type: "testContent", text: "保证年化收益 20%", at });
    expect(n.audit[0]?.result).toBe("blocked");
    expect(n.blocks.length).toBe(s.blocks.length + 1);
  });

  it("simulated experiment conversions change lift", () => {
    let s = seedData();
    const e = s.experiments.find((x) => x.id === "EXP-002")!;
    const before = experimentStats(s, e).treatment.conversions;
    s = applyAction(s, { type: "simulateConversion", experimentId: "EXP-002", group: "treatment", count: 5, at });
    expect(experimentStats(s, s.experiments.find((x) => x.id === "EXP-002")!).treatment.conversions).toBe(before + 5);
  });

  it("a bill can only be confirmed after reconciliation", () => {
    let s = applyAction(seedData(), { type: "generateBill", period: "2026-12", incrementalKyc: 50, at });
    s = applyAction(s, { type: "confirmBill", id: "BILL-2026-12", at });
    expect(s.bills.find((b) => b.id === "BILL-2026-12")!.status).toBe("draft");
    s = applyAction(s, { type: "reconcileBill", id: "BILL-2026-12", matched: true, at });
    s = applyAction(s, { type: "confirmBill", id: "BILL-2026-12", at });
    expect(s.bills.find((b) => b.id === "BILL-2026-12")!.status).toBe("confirmed");
  });

  it("seed is deterministic", () => {
    expect(JSON.stringify(seedData())).toBe(JSON.stringify(seedData()));
  });
});
