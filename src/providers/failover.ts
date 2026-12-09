import { ProviderError } from "@/lib/errors";
import type { BlockchainProvider, FeeEstimates } from "./types";

/**
 * Tries providers in order. Any failure, including "not found" (providers can disagree about
 * very new or evicted transactions), moves on to the next one. The error from the first provider
 * is reported if all fail, because that is the one the user's request primarily depends on.
 */
export class FailoverProvider implements BlockchainProvider {
  readonly name: string;
  constructor(private providers: BlockchainProvider[]) {
    if (providers.length === 0) throw new Error("FailoverProvider needs at least one provider");
    this.name = providers.map((p) => p.name).join(" > ");
  }

  private async run<T>(fn: (p: BlockchainProvider) => Promise<T>): Promise<T> {
    let first: ProviderError | null = null;
    for (const p of this.providers) {
      try {
        return await fn(p);
      } catch (e) {
        if (!(e instanceof ProviderError)) throw e;
        first ??= e;
      }
    }
    throw first!;
  }

  getTransaction(txid: string) { return this.run((p) => p.getTransaction(txid)); }
  getTipHeight() { return this.run((p) => p.getTipHeight()); }
  getRecommendedFees(): Promise<FeeEstimates> { return this.run((p) => p.getRecommendedFees()); }
  getRawHex(txid: string) { return this.run((p) => p.getRawHex(txid)); }
}
