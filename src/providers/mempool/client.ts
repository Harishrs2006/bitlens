import { z } from "zod";
import { ProviderError } from "@/lib/errors";
import type { BlockchainProvider, FeeEstimates } from "../types";
import { MempoolTxSchema } from "./schema";
import { normalizeMempoolTx } from "./normalize";

const REQUEST_TIMEOUT_MS = 8_000;
const MAX_HEX_CHARS = 2_000_000; // consensus limit is 4 MB of weight; refuse anything absurd

const MempoolFeesSchema = z.object({ fastestFee: z.number(), halfHourFee: z.number(), hourFee: z.number(), economyFee: z.number() });

/**
 * Both mempool.space and Blockstream expose the same Esplora-style REST API for transactions,
 * so they share this implementation. Only the host (fixed by server config, never by user input) differs.
 */
export class MempoolSpaceProvider implements BlockchainProvider {
  constructor(
    protected base: string = process.env.MEMPOOL_API_BASE ?? "https://mempool.space/api",
    protected fetchImpl: typeof fetch = fetch,
    readonly name: string = "mempool.space",
  ) {}

  protected async get(path: string): Promise<Response> {
    let res: Response;
    try {
      res = await this.fetchImpl(`${this.base}${path}`, {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        headers: { accept: "application/json" },
      });
    } catch (e) {
      if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError"))
        throw new ProviderError("TIMEOUT", "The blockchain provider took too long to respond.");
      throw new ProviderError("UNAVAILABLE", "Could not reach the blockchain provider.");
    }
    if (res.status === 404) throw new ProviderError("NOT_FOUND", "Transaction not found.");
    if (res.status === 429) throw new ProviderError("RATE_LIMITED", "Provider rate limit reached. Try again shortly.");
    if (!res.ok) throw new ProviderError("UNAVAILABLE", `Provider returned HTTP ${res.status}.`);
    return res;
  }

  async getTransaction(txid: string) {
    const res = await this.get(`/tx/${txid}`);
    const parsed = MempoolTxSchema.safeParse(await res.json().catch(() => null));
    if (!parsed.success) throw new ProviderError("BAD_RESPONSE", "Provider returned unexpected data.");
    return normalizeMempoolTx(parsed.data, this.name);
  }

  async getTipHeight() {
    const res = await this.get(`/blocks/tip/height`);
    const n = Number(await res.text());
    if (!Number.isSafeInteger(n) || n < 0) throw new ProviderError("BAD_RESPONSE", "Invalid tip height.");
    return n;
  }

  async getRecommendedFees(): Promise<FeeEstimates> {
    const res = await this.get("/v1/fees/recommended");
    const p = MempoolFeesSchema.safeParse(await res.json().catch(() => null));
    if (!p.success) throw new ProviderError("BAD_RESPONSE", "Provider returned unexpected fee data.");
    return { fastest: p.data.fastestFee, halfHour: p.data.halfHourFee, hour: p.data.hourFee, economy: p.data.economyFee };
  }

  async getRawHex(txid: string) {
    const hex = (await (await this.get(`/tx/${txid}/hex`)).text()).trim().toLowerCase();
    if (hex.length === 0 || hex.length > MAX_HEX_CHARS || hex.length % 2 !== 0 || !/^[0-9a-f]+$/.test(hex))
      throw new ProviderError("BAD_RESPONSE", "Provider returned invalid transaction data.");
    return hex;
  }
}

const EsploraFeesSchema = z.record(z.string(), z.number());

/** Blockstream's Esplora API: same transaction format, different fee-estimate format. */
export class BlockstreamProvider extends MempoolSpaceProvider {
  constructor(base: string = "https://blockstream.info/api", fetchImpl: typeof fetch = fetch) {
    super(base, fetchImpl, "blockstream.info");
  }
  async getRecommendedFees(): Promise<FeeEstimates> {
    const res = await this.get("/fee-estimates");
    const p = EsploraFeesSchema.safeParse(await res.json().catch(() => null));
    const at = (t: string) => p.success ? p.data[t] : undefined;
    const r = { fastest: at("1"), halfHour: at("3"), hour: at("6"), economy: at("144") };
    if (r.fastest === undefined || r.halfHour === undefined || r.hour === undefined || r.economy === undefined)
      throw new ProviderError("BAD_RESPONSE", "Provider returned unexpected fee data.");
    const round = (n: number) => Math.max(1, Math.round(n));
    return { fastest: round(r.fastest), halfHour: round(r.halfHour), hour: round(r.hour), economy: round(r.economy) };
  }
}
