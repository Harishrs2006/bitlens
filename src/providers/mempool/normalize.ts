import { toSats } from "@/domain/sats";
import { vsizeFromWeight } from "@/domain/fees";
import type { Tx } from "@/domain/types";
import type { MempoolTx } from "./schema";

export function normalizeMempoolTx(raw: MempoolTx, source = "mempool.space"): Tx {
  const { status } = raw;
  return {
    txid: raw.txid,
    source,
    version: raw.version,
    locktime: raw.locktime,
    size: raw.size,
    weight: raw.weight,
    vsize: vsizeFromWeight(raw.weight),
    reportedFee: raw.fee == null ? null : toSats(raw.fee),
    inputs: raw.vin.map((i, index) => ({
      index,
      isCoinbase: i.is_coinbase,
      prevTxid: i.is_coinbase ? null : i.txid,
      prevVout: i.is_coinbase ? null : i.vout,
      prevout: i.prevout
        ? {
            value: toSats(i.prevout.value),
            scriptPubKey: i.prevout.scriptpubkey,
            scriptAsm: i.prevout.scriptpubkey_asm,
            scriptType: i.prevout.scriptpubkey_type,
            address: i.prevout.scriptpubkey_address ?? null,
          }
        : null,
      scriptSig: i.scriptsig,
      witness: i.witness ?? [],
      sequence: i.sequence,
    })),
    outputs: raw.vout.map((o, index) => ({
      index,
      value: toSats(o.value),
      scriptPubKey: o.scriptpubkey,
      scriptAsm: o.scriptpubkey_asm,
      scriptType: o.scriptpubkey_type,
      address: o.scriptpubkey_address ?? null,
    })),
    status:
      status.confirmed && status.block_height !== undefined
        ? {
            state: "confirmed",
            blockHeight: status.block_height,
            blockHash: status.block_hash ?? null,
            blockTime: status.block_time ?? null,
          }
        : { state: "unconfirmed" },
  };
}
