import { analyze } from "@/domain/analyze";
import { HTTP_STATUS, ProviderError, type ProviderErrorCode } from "@/lib/errors";
import { provider } from "@/lib/provider";

export type TxResult = { ok: true; json: string } | { ok: false; code: ProviderErrorCode | "INTERNAL"; message: string; status: number };

/** bigint is not JSON-serializable; satoshi amounts are sent as decimal strings. */
function replacer(_k: string, v: unknown) {
  return typeof v === "bigint" ? v.toString() : v;
}

/** Shared by the API route and server-side page rendering, so both paths behave identically. */
export async function fetchTxResult(txid: string): Promise<TxResult> {
  try {
    const tx = await provider.getTransaction(txid);
    // Tip height is best-effort: if it fails we report confirmations as unknown rather than guessing.
    const tip = await provider.getTipHeight().catch(() => null);
    return { ok: true, json: JSON.stringify({ tx, analysis: analyze(tx, tip), tipHeight: tip, fetchedAt: Date.now() }, replacer) };
  } catch (e) {
    if (e instanceof ProviderError) return { ok: false, code: e.code, message: e.message, status: HTTP_STATUS[e.code] };
    console.error("tx service failure"); // no TXID or user data in logs
    return { ok: false, code: "INTERNAL", message: "Unexpected error.", status: 500 };
  }
}
