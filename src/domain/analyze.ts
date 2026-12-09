import { computeTotals, type Totals } from "./aggregate";
import { feeRate } from "./fees";
import type { Tx } from "./types";

export interface Analysis {
  totals: Totals;
  feeRate: string | null; // sat/vB, 2 decimals
  /** True if provider-reported fee disagrees with inputs - outputs (should never happen; surfaced, not hidden). */
  feeMismatch: boolean;
  confirmations: number | null; // null = unknown (tip height unavailable) or unconfirmed => 0 handled below
}

export function analyze(tx: Tx, tipHeight: number | null): Analysis {
  const totals = computeTotals(tx);
  // Coinbase transactions have no fee (the provider reports 0, which would be misleading as a rate).
  const fee = totals.isCoinbase ? null : (totals.fee ?? tx.reportedFee);
  const feeMismatch = totals.fee !== null && tx.reportedFee !== null && totals.fee !== tx.reportedFee;
  let confirmations: number | null = null;
  if (tx.status.state === "unconfirmed") confirmations = 0;
  else if (tipHeight !== null) confirmations = Math.max(0, tipHeight - tx.status.blockHeight + 1);
  return { totals, feeRate: fee === null ? null : feeRate(fee, tx.vsize), feeMismatch, confirmations };
}
