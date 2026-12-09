"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { reviveTxResponse, type TxResponse } from "@/lib/revive";

export type TxState =
  | { status: "loading" }
  | { status: "ready"; data: TxResponse }
  | { status: "error"; code: string; message: string };

type Mode = "initial" | "retry" | "refresh";

/** Mount this with key={txid} so state resets cleanly when the TXID changes. */
export function useTx(txid: string) {
  const [state, setState] = useState<TxState>({ status: "loading" });
  const inflight = useRef<AbortController | null>(null);

  const load = useCallback(
    async (mode: Mode) => {
      if (inflight.current) return; // never stack duplicate requests
      const ctrl = new AbortController();
      inflight.current = ctrl;
      if (mode === "retry") setState({ status: "loading" });
      // A failed background refresh must not wipe good data that is already on screen.
      const fail = (code: string, message: string) => mode !== "refresh" && setState({ status: "error", code, message });
      try {
        const res = await fetch(`/api/tx/${txid}`, { signal: ctrl.signal });
        const body: unknown = await res.json().catch(() => null);
        if (!res.ok) {
          const b = (body ?? {}) as { error?: string; message?: string };
          return fail(b.error ?? "UNAVAILABLE", b.message ?? "Request failed.");
        }
        setState({ status: "ready", data: reviveTxResponse(body) });
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        if (e instanceof Error && e.name === "ZodError") fail("BAD_RESPONSE", "Unexpected data.");
        else fail("UNAVAILABLE", "Could not reach the server. Check your connection.");
      } finally {
        if (inflight.current === ctrl) inflight.current = null;
      }
    },
    [txid],
  );

  useEffect(() => {
    // Subscribing to an external system (network): state is only set after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load("initial");
    return () => {
      inflight.current?.abort();
      inflight.current = null;
    };
  }, [load]);

  return { state, retry: () => load("retry"), refresh: () => load("refresh") };
}
