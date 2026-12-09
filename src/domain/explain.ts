import type { Analysis } from "./analyze";
import { formatBtc, formatSats } from "./sats";
import type { Tx } from "./types";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function formatUtc(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toISOString().replace("T", " ").slice(0, 16) + " UTC";
}

export interface Explanation {
  inputs: string;
  outputs: string;
  fee: string;
  status: string;
}

/** Deterministic templates over verified data. Never invents facts. */
export function explainTx(tx: Tx, a: Analysis): Explanation {
  const { totals } = a;
  const nIn = tx.inputs.length;
  const nOut = tx.outputs.length;

  let inputs: string;
  if (totals.isCoinbase)
    inputs = "This is a coinbase transaction. It has no real inputs: it creates brand-new bitcoin as the reward for the miner who found this block.";
  else if (totals.totalIn !== null)
    inputs = `This transaction spends ${plural(nIn, "earlier output")} worth ${formatSats(totals.totalIn)} satoshis (${formatBtc(totals.totalIn)} BTC) in total. Each input points to one specific output of an earlier transaction and unlocks it.`;
  else
    inputs = `This transaction has ${plural(nIn, "input")}, but the data source did not provide the value of ${plural(totals.unknownInputs, "of them")}, so the total input value cannot be calculated here.`;

  const hasOpReturn = tx.outputs.some((o) => o.scriptType === "op_return");
  const outputs =
    `It creates ${plural(nOut, "new output")} worth ${formatSats(totals.totalOut)} satoshis (${formatBtc(totals.totalOut)} BTC) in total. Each output locks coins to a script, usually an address, that only its owner can spend later.` +
    (hasOpReturn ? " One output is an OP_RETURN, which carries data and cannot be spent." : "");

  let fee: string;
  if (totals.isCoinbase)
    fee = "A coinbase transaction pays no fee. Its outputs include the block subsidy plus the fees of the other transactions in the block, so the fees cannot be isolated from this transaction alone.";
  else if (totals.fee === null)
    fee = "The fee cannot be calculated because some input values are unavailable.";
  else if (totals.fee === 0n)
    fee = "This transaction pays no fee (0 satoshis). That is unusual today; miners normally need a fee to include a transaction.";
  else
    fee = `The transaction pays ${formatSats(totals.fee)} satoshis (${formatBtc(totals.fee)} BTC) to incentivize miners to include it in a block. That is ${a.feeRate} sat/vB: the fee divided by the transaction's size of ${formatSats(BigInt(tx.vsize))} virtual bytes.`;

  let status: string;
  if (tx.status.state === "unconfirmed")
    status = "This transaction is not in a block yet. It is waiting in the mempool for a miner to include it.";
  else {
    const when = tx.status.blockTime ? ` (mined ${formatUtc(tx.status.blockTime)})` : "";
    const conf = a.confirmations === null ? "The current confirmation count is unavailable right now." : `It has ${plural(a.confirmations, "confirmation")}.`;
    status = `This transaction is in block ${tx.status.blockHeight}${when}. ${conf}`;
  }
  return { inputs, outputs, fee, status };
}
