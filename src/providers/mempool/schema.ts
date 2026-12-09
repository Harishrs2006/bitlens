import { z } from "zod";

const script = {
  scriptpubkey: z.string(),
  scriptpubkey_asm: z.string().default(""),
  scriptpubkey_type: z.string().default("unknown"),
  scriptpubkey_address: z.string().optional(),
  value: z.number(),
};

export const MempoolTxSchema = z.object({
  txid: z.string().regex(/^[0-9a-f]{64}$/),
  version: z.number(),
  locktime: z.number(),
  size: z.number(),
  weight: z.number(),
  fee: z.number().nullish(),
  vin: z.array(
    z.object({
      txid: z.string(),
      vout: z.number(),
      prevout: z.object(script).nullish(),
      scriptsig: z.string().default(""),
      witness: z.array(z.string()).optional(),
      is_coinbase: z.boolean().default(false),
      sequence: z.number(),
    }),
  ),
  vout: z.array(z.object(script)),
  status: z.object({
    confirmed: z.boolean(),
    block_height: z.number().optional(),
    block_hash: z.string().optional(),
    block_time: z.number().optional(),
  }),
});

export type MempoolTx = z.infer<typeof MempoolTxSchema>;
