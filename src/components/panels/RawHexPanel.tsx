"use client";
import { useState } from "react";
import { verifyTxid, type HashCheck } from "@/domain/rawtx";
import { CopyButton } from "@/components/ui/CopyButton";
import { Section } from "@/components/ui/Field";

type State = { s: "idle" } | { s: "loading" } | { s: "error"; message: string } | { s: "ready"; hex: string; check: HashCheck };

export function RawHexPanel({ txid }: { txid: string }) {
  const [st, setSt] = useState<State>({ s: "idle" });

  async function load() {
    setSt({ s: "loading" });
    try {
      const res = await fetch(`/api/tx/${txid}/hex`);
      if (!res.ok) throw new Error();
      const hex = (await res.text()).trim();
      setSt({ s: "ready", hex, check: await verifyTxid(hex, txid) });
    } catch {
      setSt({ s: "error", message: "Could not load the raw transaction right now." });
    }
  }

  return (
    <Section title="Raw transaction (hex)">
      {st.s === "idle" && (
        <div>
          <p className="mb-3 text-sm text-muted">The exact bytes of the transaction as broadcast to the network, loaded on request.</p>
          <button type="button" onClick={load} className="rounded border border-line px-3 py-1.5 text-sm text-muted hover:text-text">Load raw hex</button>
        </div>
      )}
      {st.s === "loading" && <p className="text-sm text-muted" aria-live="polite">Loading&hellip;</p>}
      {st.s === "error" && (
        <p className="text-sm text-fee" role="alert">{st.message} <button type="button" onClick={load} className="underline">Retry</button></p>
      )}
      {st.s === "ready" && (
        <div>
          <p className="mb-2 text-xs" aria-live="polite">
            {st.check.status === "verified" && <span className="text-ok">Integrity check passed: hashing these bytes (double SHA-256) reproduces this TXID, computed in your browser.</span>}
            {st.check.status === "mismatch" && <span className="text-fee">Integrity check FAILED: these bytes do not hash to this TXID. Do not trust this data.</span>}
            {st.check.status === "skipped" && <span className="text-muted">{st.check.reason}</span>}
          </p>
          <div className="mb-2 flex items-center justify-between text-xs text-faint">
            <span>{st.hex.length / 2} bytes</span>
            <CopyButton text={st.hex} label="Copy hex" />
          </div>
          <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded border border-line bg-bg p-3 font-mono text-xs leading-5" tabIndex={0}>{st.hex}</pre>
        </div>
      )}
    </Section>
  );
}
