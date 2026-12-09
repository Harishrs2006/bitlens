import { parseTxid } from "@/domain/txid";
import { allowRequest } from "@/lib/provider";
import { fetchTxResult } from "@/lib/txService";

export async function GET(req: Request, ctx: { params: Promise<{ txid: string }> }) {
  if (!allowRequest(req.headers))
    return Response.json({ error: "RATE_LIMITED", message: "Too many requests. Please wait a moment." }, { status: 429, headers: { "retry-after": "30" } });

  const txid = parseTxid((await ctx.params).txid);
  if (!txid) return Response.json({ error: "INVALID_TXID", message: "A TXID is 64 hexadecimal characters." }, { status: 400 });

  const r = await fetchTxResult(txid);
  if (!r.ok) return Response.json({ error: r.code, message: r.message }, { status: r.status });
  const confirmed = r.json.includes('"state":"confirmed"');
  return new Response(r.json, {
    headers: { "content-type": "application/json", "cache-control": confirmed ? "public, s-maxage=15, stale-while-revalidate=30" : "no-store" },
  });
}
