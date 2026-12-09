import { parseTxid } from "@/domain/txid";
import { HTTP_STATUS, ProviderError } from "@/lib/errors";
import { allowRequest, provider } from "@/lib/provider";

export async function GET(req: Request, ctx: { params: Promise<{ txid: string }> }) {
  if (!allowRequest(req.headers)) return Response.json({ error: "RATE_LIMITED", message: "Too many requests." }, { status: 429 });
  const txid = parseTxid((await ctx.params).txid);
  if (!txid) return Response.json({ error: "INVALID_TXID", message: "A TXID is 64 hexadecimal characters." }, { status: 400 });
  try {
    return new Response(await provider.getRawHex(txid), { headers: { "content-type": "text/plain", "cache-control": "public, s-maxage=3600" } });
  } catch (e) {
    if (e instanceof ProviderError) return Response.json({ error: e.code, message: e.message }, { status: HTTP_STATUS[e.code] });
    return Response.json({ error: "INTERNAL", message: "Unexpected error." }, { status: 500 });
  }
}
