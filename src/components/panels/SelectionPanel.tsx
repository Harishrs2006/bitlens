"use client";
import Link from "next/link";
import { formatBtc, formatSats } from "@/domain/sats";
import { assessChange, CHANGE_CAVEAT } from "@/domain/change";
import type { Analysis } from "@/domain/analyze";
import { explainTx, formatUtc } from "@/domain/explain";
import type { Tx } from "@/domain/types";
import { shortHash } from "@/lib/format";
import { Field } from "@/components/ui/Field";
import { CopyButton } from "@/components/ui/CopyButton";
import { decodeOpReturn, scriptInfo } from "@/domain/script";

export type Mode = "beginner" | "advanced";

interface Props {
  tx: Tx;
  analysis: Analysis;
  selectedId: string;
  mode: Mode;
}

const amount = (v: bigint) => `${formatSats(v)} sats (${formatBtc(v)} BTC)`;

function Heading({ kind, children }: { kind: "in" | "out" | "fee" | "tx"; children: React.ReactNode }) {
  const color = { in: "text-input", out: "text-accent", fee: "text-fee", tx: "text-text" }[kind];
  return <h2 className={`mb-3 text-sm font-medium ${color}`}>{children}</h2>;
}

export function SelectionPanel({ tx, analysis, selectedId, mode }: Props) {
  const adv = mode === "advanced";
  const ex = explainTx(tx, analysis);
  const [kind, idx] = selectedId.split(":");
  const change = assessChange(tx);

  if (selectedId === "tx")
    return (
      <div>
        <Heading kind="tx">Transaction</Heading>
        {adv ? (
          <dl>
            <Field label="TXID" mono>{tx.txid} <CopyButton text={tx.txid} /></Field>
            <Field label="Version">{tx.version}</Field>
            <Field label="Locktime">{tx.locktime}</Field>
            <Field label="Size">{tx.size} bytes</Field>
            <Field label="Weight">{formatSats(BigInt(tx.weight))} WU</Field>
            <Field label="Virtual size">{formatSats(BigInt(tx.vsize))} vB</Field>
            <Field label="Inputs / outputs">{tx.inputs.length} / {tx.outputs.length}</Field>
            {tx.status.state === "confirmed" && (
              <>
                <Field label="Block height">{tx.status.blockHeight}</Field>
                {tx.status.blockHash && <Field label="Block hash" mono>{tx.status.blockHash}</Field>}
                {tx.status.blockTime && <Field label="Block time">{formatUtc(tx.status.blockTime)}</Field>}
              </>
            )}
          </dl>
        ) : (
          <div className="space-y-3 text-sm leading-6 text-muted">
            <p>{ex.inputs}</p>
            <p>{ex.outputs}</p>
            <p>{ex.fee}</p>
          </div>
        )}
      </div>
    );

  if (selectedId === "fee")
    return (
      <div>
        <Heading kind="fee">Miner fee</Heading>
        <p className="text-sm leading-6 text-muted">{ex.fee}</p>
        {adv && analysis.totals.totalIn !== null && (
          <dl className="mt-3">
            <Field label="Inputs">{amount(analysis.totals.totalIn)}</Field>
            <Field label="Outputs">{amount(analysis.totals.totalOut)}</Field>
            <Field label="Fee">{amount(analysis.totals.fee ?? 0n)}</Field>
          </dl>
        )}
      </div>
    );

  if (kind === "in" && idx !== undefined) {
    const i = tx.inputs[Number(idx)];
    if (!i) return null;
    return (
      <div>
        <Heading kind="in">Input #{i.index}</Heading>
        {!adv ? (
          <div className="space-y-3 text-sm leading-6 text-muted">
            {i.isCoinbase ? (
              <p>This is the coinbase input. It does not spend any earlier coins: it is where the block reward is created.</p>
            ) : (
              <>
                <p>
                  This input spends output number {i.prevVout} of an earlier transaction
                  {i.prevout ? <>, worth <b className="text-text">{formatBtc(i.prevout.value)} BTC</b></> : ", but its value was not provided by the data source"}.
                </p>
                {i.prevout?.address && <p>The coins were locked to address <span className="font-mono text-xs text-text">{i.prevout.address}</span>. Anyone can see that address, but the blockchain does not say who owns it.</p>}
                {i.prevTxid && <Link href={`/tx/${i.prevTxid}`} className="inline-block text-accent hover:underline">Follow the coins to the earlier transaction &rarr;</Link>}
              </>
            )}
          </div>
        ) : (
          <dl>
            {i.prevTxid && <Field label="Previous TXID" mono>{i.prevTxid} <Link className="text-accent hover:underline" href={`/tx/${i.prevTxid}`}>open</Link></Field>}
            {i.prevVout !== null && <Field label="Output index">{i.prevVout}</Field>}
            <Field label="Value">{i.prevout ? amount(i.prevout.value) : "Unknown (not provided)"}</Field>
            {i.prevout && <Field label="Script type">{i.prevout.scriptType} ({scriptInfo(i.prevout.scriptType).label})</Field>}
            {i.prevout?.address && <Field label="Address" mono>{i.prevout.address}</Field>}
            {i.prevout && <Field label="ScriptPubKey" mono>{i.prevout.scriptAsm || i.prevout.scriptPubKey}</Field>}
            <Field label="Sequence" mono>0x{i.sequence.toString(16).padStart(8, "0")}</Field>
            <Field label="ScriptSig" mono>{i.scriptSig || "(empty)"}</Field>
            <Field label="Witness">{i.witness.length === 0 ? "none" : `${i.witness.length} item${i.witness.length === 1 ? "" : "s"}`}</Field>
            {i.witness.map((w, k) => (
              <Field key={k} label={`  item ${k}`} mono>{w.length > 140 ? `${w.slice(0, 140)}… (${w.length / 2} bytes)` : w || "(empty)"}</Field>
            ))}
          </dl>
        )}
      </div>
    );
  }

  if (kind === "out" && idx !== undefined) {
    const o = tx.outputs[Number(idx)];
    if (!o) return null;
    const a = change.outputs.find((c) => c.index === o.index);
    const opReturn = o.scriptType === "op_return" ? decodeOpReturn(o.scriptPubKey) : null;
    return (
      <div>
        <Heading kind="out">Output #{o.index}</Heading>
        {!adv ? (
          <div className="space-y-3 text-sm leading-6 text-muted">
            {o.scriptType === "op_return" ? (
              <p>This output carries data instead of coins. It is an OP_RETURN output and can never be spent.</p>
            ) : (
              <p>This output sends <b className="text-text">{formatBtc(o.value)} BTC</b> to {o.address ? <>address <span className="font-mono text-xs text-text">{o.address}</span></> : <>a script of type {o.scriptType} that has no standard address</>}.</p>
            )}
            <p className="text-xs"><b className="text-text">{scriptInfo(o.scriptType).label}.</b> {scriptInfo(o.scriptType).description}</p>
            {opReturn && (
              <p className="text-xs">Embedded data (shown as plain text, never executed): {opReturn.text !== null ? <span className="font-mono text-text">{opReturn.text}</span> : <span className="font-mono text-text break-all">0x{opReturn.hex}</span>}</p>
            )}
            {change.applicable && a && (
              <p className="rounded border border-line bg-surface-2 p-3 text-xs">
                <b className="text-text">
                  {a.verdict === "possible-change" ? "Possible change." : a.verdict === "ambiguous" ? "Unclear." : "No sign of change."}
                </b>{" "}
                {a.evidence.length > 0 ? a.evidence.join(" ") : "Nothing about this output suggests it returns to the sender."} {CHANGE_CAVEAT}
              </p>
            )}
          </div>
        ) : (
          <dl>
            <Field label="Value">{amount(o.value)}</Field>
            <Field label="Script type">{o.scriptType} ({scriptInfo(o.scriptType).label})</Field>
            {o.address && <Field label="Address" mono>{o.address}</Field>}
            {opReturn && <Field label="OP_RETURN data" mono>{opReturn.text ?? `0x${opReturn.hex}`}</Field>}
            <Field label="ScriptPubKey" mono>{o.scriptAsm || o.scriptPubKey}</Field>
            <Field label="Raw script" mono>{o.scriptPubKey} <CopyButton text={o.scriptPubKey} /></Field>
            {a && <Field label="Change heuristic">{a.verdict}{a.evidence.length ? `: ${a.evidence.join(" ")}` : ""}</Field>}
          </dl>
        )}
      </div>
    );
  }

  if (kind === "group" && idx) {
    const side = idx === "in" ? tx.inputs : tx.outputs;
    return (
      <div>
        <Heading kind={idx === "in" ? "in" : "out"}>Grouped {idx === "in" ? "inputs" : "outputs"}</Heading>
        <p className="mb-3 text-sm text-muted">To keep the diagram readable, items beyond the first 24 are combined. All {side.length} are listed in the table below (Advanced mode).</p>
      </div>
    );
  }
  return <p className="text-sm text-muted">Select a node in the diagram.</p>;
}

export { shortHash };
