"use client";
import { useEffect, useState } from "react";
import type { Analysis } from "@/domain/analyze";
import { formatBtc, formatSats } from "@/domain/sats";
import type { Tx } from "@/domain/types";
import { Field, Section } from "@/components/ui/Field";

interface Estimates { fastest: number; halfHour: number; hour: number; economy: number }

export function FeePanel({ tx, analysis }: { tx: Tx; analysis: Analysis }) {
  const [est, setEst] = useState<Estimates | "failed" | null>(null);
  const fee = analysis.totals.fee;
  const rate = analysis.feeRate;
  const unconfirmed = tx.status.state === "unconfirmed";

  useEffect(() => {
    let off = false;
    fetch("/api/fees")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => !off && setEst(j))
      .catch(() => !off && setEst("failed"));
    return () => {
      off = true;
    };
  }, []);

  return (
    <Section title="Fee analysis">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <dl>
          <Field label="Fee (satoshis)">{fee !== null ? formatSats(fee) : "Not available"}</Field>
          <Field label="Fee (BTC)">{fee !== null ? formatBtc(fee) : "Not available"}</Field>
          <Field label="Fee rate">{rate ? `${rate} sat/vB` : "Not available"}</Field>
          <Field label="Virtual size">{formatSats(BigInt(tx.vsize))} vB</Field>
          <Field label="Weight">{formatSats(BigInt(tx.weight))} WU</Field>
          {analysis.feeMismatch && <Field label="Warning">The provider-reported fee differs from inputs minus outputs. Treat this transaction&apos;s fee with caution.</Field>}
        </dl>
        <div className="space-y-3 text-sm leading-6 text-muted">
          <p><b className="text-text">What is a fee?</b> Bitcoin has no fee field. The fee is simply what is left over: total inputs minus total outputs. Miners keep it.</p>
          <p><b className="text-text">What is sat/vB?</b> Satoshis paid per virtual byte. Blocks have limited space, so miners prefer transactions that pay the most per unit of space. A bigger transaction (more inputs) needs a bigger total fee for the same rate. Weight is the raw measure; virtual size is weight divided by 4, rounded up.</p>
          {est && est !== "failed" && (
            <p>
              <b className="text-text">Current network estimates:</b> next block ~{est.fastest} sat/vB, ~30 min {est.halfHour}, ~1 hour {est.hour}, economy {est.economy}.{" "}
              {unconfirmed && rate ? "Compare with this transaction's rate above to judge how soon it may confirm." : "These reflect conditions right now, not when this transaction was mined."}
            </p>
          )}
          {est === "failed" && <p>Current network fee estimates are unavailable right now.</p>}
        </div>
      </div>
    </Section>
  );
}
