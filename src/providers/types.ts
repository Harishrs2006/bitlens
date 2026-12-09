import type { Tx } from "@/domain/types";

/** Anything that can supply Bitcoin data. Swap implementations without touching the UI. */
export interface BlockchainProvider {
  getTransaction(txid: string): Promise<Tx>;
  getTipHeight(): Promise<number>;
}
