import { parseTxid } from "@/domain/txid";
import { analyze } from "@/domain/analyze";
import { HTTP_STATUS, ProviderError } from "@/lib/errors";
import { MempoolSpaceProvider } from "@/providers/mempool/client";

const provider = new MempoolSpaceProvider();

/** bigint is not JSON-serializable; send sats as decimal strings. */
function replacer(_k: string, v: unknown) {
  return typeof v === "bigint" ? v.toString() : v;
}

export async function GET(_req: Request, ctx: { params: Promise<{ txid: string }> }) {
  const txid = parseTxid((await ctx.params).txid);
  if (!txid) return Response.json({ error: "INVALID_TXID", message: "A TXID is 64 hexadecimal characters." }, { status: 400 });

  try {
    const tx = await provider.getTransaction(txid);
    // Tip height is best-effort: if it fails we report confirmations as unknown rather than guessing.
    const tip = await provider.getTipHeight().catch(() => null);
    const body = JSON.stringify({ tx, analysis: analyze(tx, tip), tipHeight: tip, fetchedAt: Date.now() }, replacer);
    return new Response(body, {
      headers: { "content-type": "application/json", "cache-control": "public, s-maxage=15, stale-while-revalidate=30" },
    });
  } catch (e) {
    if (e instanceof ProviderError)
      return Response.json({ error: e.code, message: e.message }, { status: HTTP_STATUS[e.code] });
    console.error("tx route failure"); // no TXID or user data in logs
    return Response.json({ error: "INTERNAL", message: "Unexpected error." }, { status: 500 });
  }
}
