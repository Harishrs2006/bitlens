import { MempoolSpaceProvider } from "@/providers/mempool/client";
import { createRateLimiter } from "@/lib/rate-limit";

/** Single place that chooses the data provider. */
export const provider = new MempoolSpaceProvider();

const RATE_LIMIT_PER_MINUTE = Number(process.env.RATE_LIMIT_PER_MINUTE) || 40;
const limiter = createRateLimiter(RATE_LIMIT_PER_MINUTE, 60_000);

export function allowRequest(req: Request): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return limiter(ip);
}
