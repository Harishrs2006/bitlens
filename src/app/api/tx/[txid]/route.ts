import { parseTxid } from "@/domain/txid";
import { analyze } from "@/domain/analyze";
import { HTTP_STATUS, ProviderError } from "@/lib/errors";
import { allowRequest, provider } from "@/lib/provider";

/** bigint is not JSON-serializable; send sats as decimal strings. */
function replacer(_k: string, v: unknown) {
  return typeof v === "bigint" ? v.toString() : v;
}

export async function GET(req: Request, ctx: { params: Promise<{ txid: string }> }) {
  if (!allowRequest(req))
    return Response.json({ error: "RATE_LIMITED", message: "Too many requests. Please wait a moment." }, { status: 429, headers: { "retry-after": "30" } });

  const txid = parseTxid((await ctx.params).txid);
  if (!txid) return Response.json({ error: "INVALID_TXID", message: "A TXID is 64 hexadecimal characters." }, { status: 400 });

  try {
    const tx = await provider.getTransaction(txid);
    // Tip height is best-effort: if it fails we report confirmations as unknown rather than guessing.
    const tip = await provider.getTipHeight().catch(() => null);
    const body = JSON.stringify({ tx, analysis: analyze(tx, tip), tipHeight: tip, fetchedAt: Date.now() }, replacer);
    const cache = tx.status.state === "confirmed" ? "public, s-maxage=15, stale-while-revalidate=30" : "no-store";
    return new Response(body, { headers: { "content-type": "application/json", "cache-control": cache } });
  } catch (e) {
    if (e instanceof ProviderError)
      return Response.json({ error: e.code, message: e.message }, { status: HTTP_STATUS[e.code] });
    console.error("tx route failure"); // no TXID or user data in logs
    return Response.json({ error: "INTERNAL", message: "Unexpected error." }, { status: 500 });
  }
}
