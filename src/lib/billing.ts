// Demo pricing: performance fee is charged on experiment-attributed incremental KYC passes only.
export const BILLING = { baseFee: 3000, kycFeePerIncremental: 12, monthlyCap: 1500 } as const;

export function computeBilling(incrementalKyc: number) {
  const raw = incrementalKyc * BILLING.kycFeePerIncremental;
  const performanceFee = Math.min(raw, BILLING.monthlyCap);
  return { baseFee: BILLING.baseFee, rawPerformanceFee: raw, performanceFee, capApplied: raw > BILLING.monthlyCap, total: BILLING.baseFee + performanceFee };
}
