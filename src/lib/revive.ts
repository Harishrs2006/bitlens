import { z } from "zod";
import type { Analysis } from "@/domain/analyze";
import type { Tx } from "@/domain/types";

export interface TxResponse {
  tx: Tx;
  analysis: Analysis;
  tipHeight: number | null;
  fetchedAt: number;
}

/** Satoshi amounts travel as decimal strings (JSON has no bigint) and are converted back exactly. */
const sats = z.string().regex(/^\d+$/).transform((s) => BigInt(s));
const satsOrNull = sats.nullable();

const prevout = z.object({ value: sats, scriptPubKey: z.string(), scriptAsm: z.string(), scriptType: z.string(), address: z.string().nullable() });
const status = z.discriminatedUnion("state", [
  z.object({ state: z.literal("unconfirmed") }),
  z.object({ state: z.literal("confirmed"), blockHeight: z.number(), blockHash: z.string().nullable(), blockTime: z.number().nullable() }),
]);

const ResponseSchema = z.object({
  tx: z.object({
    txid: z.string(),
    source: z.string(),
    version: z.number(),
    locktime: z.number(),
    size: z.number(),
    weight: z.number(),
    vsize: z.number(),
    reportedFee: satsOrNull,
    inputs: z.array(
      z.object({
        index: z.number(),
        isCoinbase: z.boolean(),
        prevTxid: z.string().nullable(),
        prevVout: z.number().nullable(),
        prevout: prevout.nullable(),
        scriptSig: z.string(),
        witness: z.array(z.string()),
        sequence: z.number(),
      }),
    ),
    outputs: z.array(z.object({ index: z.number(), value: sats, scriptPubKey: z.string(), scriptAsm: z.string(), scriptType: z.string(), address: z.string().nullable() })),
    status,
  }),
  analysis: z.object({
    totals: z.object({ totalOut: sats, totalIn: satsOrNull, isCoinbase: z.boolean(), fee: satsOrNull, unknownInputs: z.number() }),
    feeRate: z.string().nullable(),
    feeMismatch: z.boolean(),
    confirmations: z.number().nullable(),
  }),
  tipHeight: z.number().nullable(),
  fetchedAt: z.number(),
});

export function reviveTxResponse(raw: unknown): TxResponse {
  return ResponseSchema.parse(raw);
}

/** JSON.stringify replacer for displaying bigint amounts as exact strings. */
export function bigintReplacer(_k: string, v: unknown) {
  return typeof v === "bigint" ? v.toString() : v;
}
