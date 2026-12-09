import type { Tx } from "./types";

/** 0.001 BTC. People usually type round payment amounts; change is whatever is left over. */
export const ROUND_UNIT_SATS = 100_000n;

export type ChangeVerdict = "possible-change" | "ambiguous" | "no-evidence";

export interface ChangeAssessment {
  index: number;
  verdict: ChangeVerdict;
  evidence: string[];
}

export interface ChangeResult {
  applicable: boolean;
  /** Why the analysis does or does not apply. Always shown to the user. */
  note: string;
  outputs: ChangeAssessment[];
}

export const CHANGE_CAVEAT =
  "The blockchain does not label change. These are heuristics (educated guesses) and can be wrong, especially for transactions made with privacy tools.";

const WEIGHT_ADDRESS_REUSE = 2;
const WEIGHT_OTHER = 1;

export function assessChange(tx: Tx): ChangeResult {
  if (tx.inputs.some((i) => i.isCoinbase))
    return { applicable: false, note: "Coinbase transactions create new coins as a block reward, so there is no change.", outputs: [] };

  const candidates = tx.outputs.filter((o) => o.scriptType !== "op_return");
  if (candidates.length < 2)
    return {
      applicable: false,
      note: "Only one spendable output, so no change output was created (for example a full-balance send or a consolidation).",
      outputs: [],
    };

  const known = tx.inputs.flatMap((i) => (i.prevout ? [i.prevout] : []));
  const allInputsKnown = known.length === tx.inputs.length;
  const inputAddresses = new Set(known.flatMap((p) => (p.address ? [p.address] : [])));
  const inputTypes = new Set(known.map((p) => p.scriptType));
  const sharedType = allInputsKnown && inputTypes.size === 1 ? [...inputTypes][0]! : null;

  const scored = candidates.map((o) => {
    const evidence: string[] = [];
    let score = 0;
    const others = candidates.filter((c) => c.index !== o.index);

    if (o.address && inputAddresses.has(o.address)) {
      evidence.push("Pays back to an address that also funded this transaction (address reuse), a strong sign of change.");
      score += WEIGHT_ADDRESS_REUSE;
    }
    if (sharedType && o.scriptType === sharedType && others.some((c) => c.scriptType !== sharedType)) {
      evidence.push(`Uses the same script type (${sharedType}) as every input while the other output(s) differ. Wallets usually return change to their own script type.`);
      score += WEIGHT_OTHER;
    }
    const isRound = (v: bigint) => v > 0n && v % ROUND_UNIT_SATS === 0n;
    if (!isRound(o.value) && others.some((c) => isRound(c.value))) {
      evidence.push("Its amount is not round while another output is. Payments tend to be round, change is whatever remains.");
      score += WEIGHT_OTHER;
    }
    return { index: o.index, evidence, score };
  });

  const top = Math.max(...scored.map((s) => s.score));
  const topCount = scored.filter((s) => s.score === top).length;

  const outputs: ChangeAssessment[] = scored.map((s) => ({
    index: s.index,
    evidence: s.evidence,
    verdict: s.score === 0 ? "no-evidence" : top > 0 && s.score === top && topCount === 1 ? "possible-change" : "ambiguous",
  }));

  const note = allInputsKnown
    ? "Heuristics compare each output with the inputs that funded the transaction."
    : "Some input details were not provided by the data source, so input-based evidence is limited.";
  return { applicable: true, note, outputs };
}
