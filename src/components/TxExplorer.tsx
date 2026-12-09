"use client";
import dynamic from "next/dynamic";
import { MotionConfig } from "framer-motion";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { formatBtc, formatSats } from "@/domain/sats";
import { shortHash } from "@/lib/format";
import { useTx } from "@/hooks/useTx";
import { useLiveStatus } from "@/hooks/useLiveStatus";
import { FlowDiagram } from "@/components/flow/FlowDiagram";
import { SelectionPanel, type Mode } from "@/components/panels/SelectionPanel";
import { FeePanel } from "@/components/panels/FeePanel";
import { ConfirmationPanel } from "@/components/panels/ConfirmationPanel";
import { ChangePanel } from "@/components/panels/ChangePanel";
import { CopyButton } from "@/components/ui/CopyButton";
import { SearchBox } from "@/components/search/SearchBox";
import { explainTx } from "@/domain/explain";

const AdvancedPanel = dynamic(() => import("@/components/panels/AdvancedPanel"), {
  loading: () => <p className="text-sm text-muted">Loading technical details&hellip;</p>,
});

const ERROR_COPY: Record<string, string> = {
  NOT_FOUND: "We could not find that transaction. Check the TXID, or it may not have reached the network yet.",
  RATE_LIMITED: "Too many requests right now. Wait a few seconds and try again.",
  TIMEOUT: "The blockchain data provider is slow to respond. Try again.",
  UNAVAILABLE: "The blockchain data provider is unreachable right now. Try again shortly.",
  BAD_RESPONSE: "The provider returned data we could not safely read, so nothing is shown.",
  INVALID_TXID: "That is not a valid transaction ID.",
};

export function TxExplorer({ txid }: { txid: string }) {
  const { state, retry, refresh } = useTx(txid);
  // Selection and mode live in the URL (?sel=out:1&mode=advanced) so any view can be shared or bookmarked.
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const mode: Mode = params.get("mode") === "advanced" ? "advanced" : "beginner";
  const rawSel = params.get("sel") ?? "tx";
  const update = (next: { sel?: string; mode?: Mode }) => {
    const p = new URLSearchParams(params.toString());
    if (next.sel !== undefined) {
      if (next.sel === "tx") p.delete("sel");
      else p.set("sel", next.sel);
    }
    if (next.mode !== undefined) {
      if (next.mode === "beginner") p.delete("mode");
      else p.set("mode", next.mode);
    }
    const q = p.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  };
  const setSelected = (id: string) => update({ sel: id });
  const setMode = (m: Mode) => update({ mode: m });
  const conn = useLiveStatus(txid, refresh, state.status === "ready");

  if (state.status === "loading")
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6" aria-busy="true" aria-live="polite">
        <p className="mb-4 text-sm text-muted">Fetching transaction {shortHash(txid)} from the Bitcoin network&hellip;</p>
        <div className="h-[28rem] animate-pulse rounded-lg border border-line bg-surface" />
      </div>
    );

  if (state.status === "error")
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6" role="alert">
        <h1 className="text-xl font-semibold">Could not load this transaction</h1>
        <p className="mt-2 text-muted">{ERROR_COPY[state.code] ?? state.message}</p>
        <div className="mt-6 flex gap-3">
          {state.code !== "NOT_FOUND" && <button onClick={retry} className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-black">Try again</button>}
        </div>
        <div className="mt-8"><SearchBox compact /></div>
      </div>
    );

  const { tx, analysis, fetchedAt } = state.data;
  const validIds = new Set(["tx", "fee", "group:in", "group:out", ...tx.inputs.map((i) => `in:${i.index}`), ...tx.outputs.map((o) => `out:${o.index}`)]);
  const selected = validIds.has(rawSel) ? rawSel : "tx";
  const t = analysis.totals;
  const ex = explainTx(tx, analysis);
  const confirmed = tx.status.state === "confirmed";

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-6"><SearchBox initial={tx.txid} compact /></div>

        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className={`rounded-full border px-2 py-0.5 text-xs ${confirmed ? "border-ok/40 text-ok" : "border-warn/40 text-warn"}`}>
                {confirmed ? (analysis.confirmations === null ? "Confirmed" : `${formatSats(BigInt(analysis.confirmations))} confirmation${analysis.confirmations === 1 ? "" : "s"}`) : "Unconfirmed"}
              </span>
              {t.isCoinbase && <span className="rounded-full border border-line-strong px-2 py-0.5 text-xs text-muted">Coinbase</span>}
            </div>
            <h1 className="mt-2 flex flex-wrap items-center gap-2 font-mono text-sm text-muted">
              <span className="break-all">{tx.txid}</span>
              <CopyButton text={tx.txid} label="Copy TXID" />
            </h1>
            <p className="mt-2 max-w-3xl text-sm text-muted">{ex.status}</p>
          </div>
          <div role="tablist" aria-label="Detail level" className="flex rounded-lg border border-line p-0.5 text-sm">
            {(["beginner", "advanced"] as const).map((m) => (
              <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={`rounded-md px-3 py-1.5 capitalize transition-colors ${mode === m ? "bg-surface-2 text-text" : "text-muted hover:text-text"}`}>
                {m}
              </button>
            ))}
          </div>
        </div>

        <dl className="mb-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
          {[
            ["Total in", t.totalIn !== null ? `${formatBtc(t.totalIn)} BTC` : t.isCoinbase ? "New coins" : "Unknown"],
            ["Total out", `${formatBtc(t.totalOut)} BTC`],
            ["Fee", t.fee !== null ? `${formatSats(t.fee)} sats` : "n/a"],
            ["Fee rate", analysis.feeRate ? `${analysis.feeRate} sat/vB` : "n/a"],
          ].map(([k, v]) => (
            <div key={k} className="bg-surface px-4 py-3">
              <dt className="text-xs text-muted">{k}</dt>
              <dd className="mt-0.5 font-mono text-sm">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <FlowDiagram tx={tx} analysis={analysis} selectedId={selected} onSelect={setSelected} />
          <aside className="rounded-lg border border-line bg-surface p-4 lg:max-h-[75vh] lg:overflow-auto" aria-live="polite" aria-label="Selected item details">
            <SelectionPanel tx={tx} analysis={analysis} selectedId={selected} mode={mode} />
          </aside>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <FeePanel tx={tx} analysis={analysis} />
          <ConfirmationPanel tx={tx} analysis={analysis} fetchedAt={fetchedAt} conn={conn} />
        </div>
        <div className="mt-4"><ChangePanel tx={tx} onSelect={setSelected} /></div>
        {mode === "advanced" && <div className="mt-4"><AdvancedPanel tx={tx} /></div>}
      </div>
    </MotionConfig>
  );
}
