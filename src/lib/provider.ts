import { BlockstreamProvider, MempoolSpaceProvider } from "@/providers/mempool/client";
import { FailoverProvider } from "@/providers/failover";
import { createRateLimiter } from "@/lib/rate-limit";

/** Single place that chooses the data provider. */
// Primary: mempool.space. Fallback: Blockstream. Set FALLBACK_API_BASE="" to disable the fallback (used by the e2e tests).
const fallback = process.env.FALLBACK_API_BASE ?? "https://blockstream.info/api";
export const provider = new FailoverProvider([new MempoolSpaceProvider(), ...(fallback ? [new BlockstreamProvider(fallback)] : [])]);

const RATE_LIMIT_PER_MINUTE = Number(process.env.RATE_LIMIT_PER_MINUTE) || 40;
const limiter = createRateLimiter(RATE_LIMIT_PER_MINUTE, 60_000);

export function allowRequest(headers: Headers): boolean {
  const ip = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return limiter(ip);
}
