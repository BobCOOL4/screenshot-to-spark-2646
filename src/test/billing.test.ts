import { describe, expect, it } from "vitest";
import { computeBilling, BILLING } from "@/lib/billing";

describe("performance billing", () => {
  it("charges per incremental KYC pass below the cap", () => {
    expect(computeBilling(10).performanceFee).toBe(10 * BILLING.kycFeePerIncremental);
  });
  it("applies cap protection", () => {
    const b = computeBilling(100000);
    expect(b.performanceFee).toBe(BILLING.monthlyCap);
    expect(b.capApplied).toBe(true);
  });
});
