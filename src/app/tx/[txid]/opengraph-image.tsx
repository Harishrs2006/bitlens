import { analyze } from "@/domain/analyze";
import { formatBtc, formatSats } from "@/domain/sats";
import { parseTxid } from "@/domain/txid";
import { shortHash } from "@/lib/format";
import { ogImage, OG_SIZE } from "@/lib/og";
import { provider } from "@/lib/provider";

export const alt = "Bitcoin transaction summary";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ txid: string }> }) {
  const txid = parseTxid((await params).txid);
  let body: { title: string; lines: string[] } = { title: "Bitcoin transaction", lines: ["Open it in BitLens to see the full flow."] };
  if (txid) {
    try {
      const tx = await provider.getTransaction(txid);
      const a = analyze(tx, null);
      const status = tx.status.state === "confirmed" ? `Confirmed in block ${tx.status.blockHeight}` : "Unconfirmed";
      body = {
        title: `Transaction ${shortHash(txid, 8, 8)}`,
        lines: [
          `${tx.inputs.length} input${tx.inputs.length === 1 ? "" : "s"} → ${tx.outputs.length} output${tx.outputs.length === 1 ? "" : "s"}`,
          `${formatBtc(a.totals.totalOut)} BTC moved`,
          a.totals.isCoinbase ? "Coinbase: new coins" : a.totals.fee !== null ? `Fee ${formatSats(a.totals.fee)} sats` : "Fee unavailable",
          status,
        ],
      };
    } catch {
      /* fall back to the generic card: a social preview must never error */
    }
  }
  return ogImage(
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ fontSize: 56, fontWeight: 700, color: "#f7931a", fontFamily: "monospace" }}>{body.title}</div>
      {body.lines.map((l) => (
        <div key={l} style={{ fontSize: 40, color: "#ececf0" }}>{l}</div>
      ))}
    </div>,
  );
}
