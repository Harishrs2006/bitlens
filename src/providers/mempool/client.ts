import { ProviderError } from "@/lib/errors";
import { z } from "zod";
import type { BlockchainProvider } from "../types";
import { MempoolTxSchema } from "./schema";
import { normalizeMempoolTx } from "./normalize";

/** Only this host is ever contacted. Override via MEMPOOL_API_BASE (server env), never user input. */
const DEFAULT_BASE = "https://mempool.space/api";
const REQUEST_TIMEOUT_MS = 8_000;

export class MempoolSpaceProvider implements BlockchainProvider {
  constructor(
    private base: string = process.env.MEMPOOL_API_BASE ?? DEFAULT_BASE,
    private fetchImpl: typeof fetch = fetch,
  ) {}

  private async get(path: string): Promise<Response> {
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
    return normalizeMempoolTx(parsed.data);
  }

  async getTipHeight() {
    const res = await this.get(`/blocks/tip/height`);
    const n = Number(await res.text());
    if (!Number.isSafeInteger(n) || n < 0) throw new ProviderError("BAD_RESPONSE", "Invalid tip height.");
    return n;
  }

  async getRecommendedFees() {
    const res = await this.get("/v1/fees/recommended");
    const p = FeesSchema.safeParse(await res.json().catch(() => null));
    if (!p.success) throw new ProviderError("BAD_RESPONSE", "Provider returned unexpected fee data.");
    return { fastest: p.data.fastestFee, halfHour: p.data.halfHourFee, hour: p.data.hourFee, economy: p.data.economyFee };
  }
}

const FeesSchema = z.object({
  fastestFee: z.number(),
  halfHourFee: z.number(),
  hourFee: z.number(),
  economyFee: z.number(),
});
