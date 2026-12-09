/** All amounts are integer satoshis stored as bigint. Never use floats for money. */
export type Sats = bigint;

export interface Prevout {
  value: Sats;
  scriptPubKey: string; // hex
  scriptAsm: string;
  scriptType: string; // e.g. p2wpkh, p2tr, p2pkh, op_return
  address: string | null;
}

export interface TxInput {
  index: number;
  isCoinbase: boolean;
  /** Outpoint: the earlier transaction output being spent. Null for coinbase. */
  prevTxid: string | null;
  prevVout: number | null;
  /** Null when the provider did not supply the spent output (value is UNKNOWN, not zero). */
  prevout: Prevout | null;
  scriptSig: string;
  witness: string[];
  sequence: number;
}

export interface TxOutput {
  index: number;
  value: Sats;
  scriptPubKey: string;
  scriptAsm: string;
  scriptType: string;
  address: string | null;
}

export type TxStatus =
  | { state: "unconfirmed" }
  | { state: "confirmed"; blockHeight: number; blockHash: string | null; blockTime: number | null };

export interface Tx {
  txid: string;
  /** Which data provider supplied this transaction, e.g. "mempool.space". Shown in the UI. */
  source: string;
  version: number;
  locktime: number;
  size: number;
  weight: number;
  vsize: number;
  /** Fee as reported by the provider; cross-checked against inputs - outputs when possible. */
  reportedFee: Sats | null;
  inputs: TxInput[];
  outputs: TxOutput[];
  status: TxStatus;
}
