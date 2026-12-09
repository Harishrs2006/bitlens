"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { parseTxid } from "@/domain/txid";

export function SearchBox({ initial = "", compact = false }: { initial?: string; compact?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const lastSubmitted = useRef<string | null>(null);

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const txid = parseTxid(value);
    if (!txid) {
      setError(value.trim() === "" ? "Paste a transaction ID to begin." : "That is not a valid TXID. It must be exactly 64 hexadecimal characters (0-9, a-f).");
      return;
    }
    setError(null);
    if (lastSubmitted.current === txid && pending) return; // prevent duplicate navigation
    lastSubmitted.current = txid;
    start(() => router.push(`/tx/${txid}`));
  }

  return (
    <form onSubmit={submit} role="search" className="w-full" noValidate>
      <label htmlFor="txid" className="sr-only">Bitcoin transaction ID</label>
      <div className={`flex items-stretch gap-2 rounded-xl border bg-surface p-1.5 transition-colors focus-within:border-accent/60 ${error ? "border-fee/60" : "border-line-strong"}`}>
        <input
          id="txid"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          onPaste={(e) => {
            const t = e.clipboardData.getData("text").trim();
            if (parseTxid(t)) {
              e.preventDefault();
              setValue(t.toLowerCase());
              setError(null);
            }
          }}
          placeholder="Paste a transaction ID (64 hex characters)"
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          inputMode="text"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "txid-error" : undefined}
          className={`min-w-0 flex-1 bg-transparent px-3 font-mono text-sm outline-none placeholder:font-sans placeholder:text-faint ${compact ? "py-2" : "py-3"}`}
        />
        <button
          type="submit"
          disabled={pending}
          className="shrink-0 rounded-lg bg-accent px-4 text-sm font-medium text-black transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "Opening…" : "Analyze"}
        </button>
      </div>
      {error && (
        <p id="txid-error" role="alert" className="mt-2 text-sm text-fee">
          {error}
        </p>
      )}
    </form>
  );
}
