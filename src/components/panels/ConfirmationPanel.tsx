"use client";
import type { Analysis } from "@/domain/analyze";
import { formatUtc } from "@/domain/explain";
import type { Tx } from "@/domain/types";
import type { Connection } from "@/hooks/useLiveStatus";
import { Field, Section } from "@/components/ui/Field";

const CONN_TEXT: Record<Connection, { label: string; dot: string }> = {
  connecting: { label: "Connecting to live updates…", dot: "bg-warn" },
  live: { label: "Live: listening for new blocks", dot: "bg-ok" },
  reconnecting: { label: "Live connection lost, reconnecting…", dot: "bg-warn" },
  polling: { label: "Live connection unavailable: checking every 30 seconds", dot: "bg-faint" },
};

export function ConfirmationPanel({ tx, analysis, fetchedAt, conn }: { tx: Tx; analysis: Analysis; fetchedAt: number; conn: Connection }) {
  const c = CONN_TEXT[conn];
  const confirmed = tx.status.state === "confirmed";
  return (
    <Section title="Confirmations">
      <dl>
        <Field label="Status">
          <span className={confirmed ? "text-ok" : "text-warn"}>{confirmed ? "Confirmed" : "Unconfirmed (in the mempool)"}</span>
        </Field>
        <Field label="Confirmations">{analysis.confirmations === null ? "Unknown right now" : analysis.confirmations}</Field>
        {tx.status.state === "confirmed" && <Field label="Block height">{tx.status.blockHeight}</Field>}
        {tx.status.state === "confirmed" && tx.status.blockTime && <Field label="Block time">{formatUtc(tx.status.blockTime)}</Field>}
        <Field label="Last updated">{new Date(fetchedAt).toISOString().slice(11, 19)} UTC</Field>
        <Field label="Data source">{tx.source}</Field>
        <Field label="Connection">
          <span className="inline-flex items-center gap-2"><i className={`inline-block h-2 w-2 rounded-full ${c.dot}`} />{c.label}</span>
        </Field>
      </dl>
      <p className="mt-3 text-sm leading-6 text-muted">
        A confirmation means a block containing the transaction was mined. Each later block adds one more, making a reversal exponentially harder. Many services treat 6 confirmations as final for large amounts.
      </p>
    </Section>
  );
}
