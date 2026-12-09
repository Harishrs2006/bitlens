import type { Sats, Tx } from "./types";

export interface Totals {
  /** Sum of outputs. Always exact. */
  totalOut: Sats;
  /** Sum of input values, or null if any input value is unknown (and tx is not coinbase). */
  totalIn: Sats | null;
  isCoinbase: boolean;
  /** Fee = totalIn - totalOut; null when it cannot be derived (coinbase or missing prevouts). */
  fee: Sats | null;
  /** Number of inputs whose value is unknown. */
  unknownInputs: number;
}

export function computeTotals(tx: Tx): Totals {
  const isCoinbase = tx.inputs.some((i) => i.isCoinbase);
  const totalOut = tx.outputs.reduce<Sats>((a, o) => a + o.value, 0n);
  if (isCoinbase) return { totalOut, totalIn: null, isCoinbase, fee: null, unknownInputs: 0 };

  let totalIn = 0n;
  let unknownInputs = 0;
  for (const i of tx.inputs) {
    if (i.prevout) totalIn += i.prevout.value;
    else unknownInputs++;
  }
  if (unknownInputs > 0) return { totalOut, totalIn: null, isCoinbase, fee: null, unknownInputs };
  return { totalOut, totalIn, isCoinbase, fee: totalIn - totalOut, unknownInputs };
}
