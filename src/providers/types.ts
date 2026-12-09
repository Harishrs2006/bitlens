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
  getTransaction(txid: string): Promise<Tx>;
  getTipHeight(): Promise<number>;
  getRecommendedFees(): Promise<FeeEstimates>;
}
