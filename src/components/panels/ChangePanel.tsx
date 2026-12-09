import { assessChange, CHANGE_CAVEAT } from "@/domain/change";
import type { Tx } from "@/domain/types";
import Link from "next/link";
import { Section } from "@/components/ui/Field";

const LABEL = { "possible-change": "Possible change", ambiguous: "Unclear", "no-evidence": "No sign of change" } as const;

export function ChangePanel({ tx, onSelect }: { tx: Tx; onSelect: (id: string) => void }) {
  const r = assessChange(tx);
  return (
    <Section title="Change detection">
      <div className="space-y-3 text-sm leading-6 text-muted">
        <p>When you spend a coin you must spend all of it, so wallets usually send the leftover back to the sender in a <b className="text-text">change output</b>. Nothing on the blockchain marks which output that is.</p>
        <p>{r.note}</p>
        {r.applicable && (
          <ul className="space-y-2">
            {r.outputs.map((o) => (
              <li key={o.index} className="rounded border border-line p-3">
                <button type="button" onClick={() => onSelect(`out:${o.index}`)} className="text-left">
                  <span className="font-medium text-text">Output #{o.index}</span>{" "}
                  <span className={o.verdict === "possible-change" ? "text-accent" : ""}>{LABEL[o.verdict]}</span>
                </button>
                {o.evidence.length > 0 && <ul className="mt-1 list-disc pl-5 text-xs">{o.evidence.map((e) => <li key={e}>{e}</li>)}</ul>}
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-faint">{CHANGE_CAVEAT} <Link href="/learn#change" className="text-accent underline underline-offset-2">Learn more about change</Link>.</p>
      </div>
    </Section>
  );
}
