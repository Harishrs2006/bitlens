import type { Tx } from "@/domain/types";

/** Current network fee estimates in sat/vB. */
export interface FeeEstimates {
  fastest: number;
  halfHour: number;
  hour: number;
  economy: number;
}

/** Anything that can supply Bitcoin data. Swap implementations without touching the UI. */
export interface BlockchainProvider {
  /** Human-readable data source name, shown in the UI. */
  readonly name: string;
  getTransaction(txid: string): Promise<Tx>;
  getTipHeight(): Promise<number>;
  getRecommendedFees(): Promise<FeeEstimates>;
  /** Serialized transaction as lowercase hex. */
  getRawHex(txid: string): Promise<string>;
}
