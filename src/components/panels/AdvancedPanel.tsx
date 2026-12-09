"use client";
import { useState } from "react";
import Link from "next/link";
import { formatBtc, formatSats } from "@/domain/sats";
import type { Tx } from "@/domain/types";
import { bigintReplacer } from "@/lib/revive";
import { shortHash } from "@/lib/format";
import { CopyButton } from "@/components/ui/CopyButton";
import { Section } from "@/components/ui/Field";
import { RawHexPanel } from "./RawHexPanel";

const PAGE = 50;

/** Loaded only in Advanced mode (code-split). Lists EVERY input/output, including those grouped in the diagram. */
export default function AdvancedPanel({ tx }: { tx: Tx }) {
  const [nIn, setNIn] = useState(PAGE);
  const [nOut, setNOut] = useState(PAGE);
  const [showJson, setShowJson] = useState(false);
  const json = showJson ? JSON.stringify(tx, bigintReplacer, 2) : "";

  return (
    <div className="space-y-4">
      <Section title={`Inputs (${tx.inputs.length})`}>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Inputs table">
          <table className="w-full min-w-[32rem] text-left text-xs">
            <thead className="text-faint"><tr><th className="py-1 pr-3">#</th><th className="pr-3">Outpoint</th><th className="pr-3">Address</th><th className="text-right">Value (sats)</th></tr></thead>
            <tbody className="font-mono">
              {tx.inputs.slice(0, nIn).map((i) => (
                <tr key={i.index} className="border-t border-line/60">
                  <td className="py-1.5 pr-3 text-muted">{i.index}</td>
                  <td className="pr-3">{i.prevTxid ? <Link className="text-accent hover:underline" href={`/tx/${i.prevTxid}`}>{shortHash(i.prevTxid, 8, 4)}:{i.prevVout}</Link> : "coinbase"}</td>
                  <td className="pr-3 text-muted">{i.prevout?.address ? shortHash(i.prevout.address, 10, 6) : "-"}</td>
                  <td className="text-right">{i.prevout ? formatSats(i.prevout.value) : "unknown"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {nIn < tx.inputs.length && <button type="button" className="mt-3 text-xs text-accent hover:underline" onClick={() => setNIn((n) => n + PAGE)}>Show more ({tx.inputs.length - nIn} left)</button>}
      </Section>

      <Section title={`Outputs (${tx.outputs.length})`}>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Outputs table">
          <table className="w-full min-w-[32rem] text-left text-xs">
            <thead className="text-faint"><tr><th className="py-1 pr-3">#</th><th className="pr-3">Type</th><th className="pr-3">Address</th><th className="text-right">Value (sats)</th></tr></thead>
            <tbody className="font-mono">
              {tx.outputs.slice(0, nOut).map((o) => (
                <tr key={o.index} className="border-t border-line/60">
                  <td className="py-1.5 pr-3 text-muted">{o.index}</td>
                  <td className="pr-3 text-muted">{o.scriptType}</td>
                  <td className="pr-3">{o.address ? shortHash(o.address, 10, 6) : "-"}</td>
                  <td className="text-right" title={`${formatBtc(o.value)} BTC`}>{formatSats(o.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {nOut < tx.outputs.length && <button type="button" className="mt-3 text-xs text-accent hover:underline" onClick={() => setNOut((n) => n + PAGE)}>Show more ({tx.outputs.length - nOut} left)</button>}
      </Section>

      <RawHexPanel txid={tx.txid} />

      <Section title="Transaction JSON">
        {!showJson ? (
          <button type="button" onClick={() => setShowJson(true)} className="rounded border border-line px-3 py-1.5 text-sm text-muted hover:text-text">Show normalized JSON</button>
        ) : (
          <div>
            <div className="mb-2 flex items-center justify-between text-xs text-faint">
              <span>Amounts are exact integer satoshis, shown as strings. {json.length > 200_000 ? "Large transaction." : ""}</span>
              <CopyButton text={json} label="Copy JSON" />
            </div>
            <pre className="max-h-96 overflow-auto rounded border border-line bg-bg p-3 font-mono text-xs leading-5">{json}</pre>
          </div>
        )}
      </Section>
    </div>
  );
}
