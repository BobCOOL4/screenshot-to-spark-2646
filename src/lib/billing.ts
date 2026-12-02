import type { BillingParams } from "./mock/types";

// Demo pricing only — not a market quote or approved price. Editable in the store (billingParams).
// Performance fee is charged on experiment-attributed incremental KYC passes only.
export const BILLING: BillingParams = { baseFee: 3000, kycFeePerIncremental: 12, monthlyCap: 1500 };

export function computeBilling(incrementalKyc: number, p: BillingParams = BILLING) {
  const raw = Math.max(0, incrementalKyc) * p.kycFeePerIncremental;
  const performanceFee = Math.min(raw, p.monthlyCap);
  return { baseFee: p.baseFee, rawPerformanceFee: raw, performanceFee, capApplied: raw > p.monthlyCap, total: p.baseFee + performanceFee, params: p };
}
