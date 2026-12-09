"use client";
import { useEffect, useRef, useState } from "react";

export type Connection = "connecting" | "live" | "reconnecting" | "polling";

const WS_URL = "wss://mempool.space/api/v1/ws";
const MAX_WS_ATTEMPTS = 5;
const BACKOFF_BASE_MS = 1_000;
const BACKOFF_MAX_MS = 30_000;
const POLL_INTERVAL_MS = 30_000;
const MIN_SIGNAL_GAP_MS = 5_000;

/** Backoff delay for reconnect attempt n (1-based), capped. Exported for tests. */
export function backoffDelay(attempt: number): number {
  return Math.min(BACKOFF_MAX_MS, BACKOFF_BASE_MS * 2 ** (attempt - 1));
}

/**
 * Listens for new blocks / tx updates over WebSocket and calls `onSignal` (throttled) so the app
 * re-fetches VERIFIED data from our API. WebSocket payloads themselves are never displayed.
 * If the socket keeps failing we fall back to capped polling, paused while the tab is hidden.
 */
export function useLiveStatus(txid: string, onSignal: () => void, enabled: boolean): Connection {
  const [conn, setConn] = useState<Connection>("connecting");
  const connRef = useRef<Connection>("connecting");
  const cb = useRef(onSignal);
  useEffect(() => {
    cb.current = onSignal;
  });

  useEffect(() => {
    if (!enabled) return;
    let ws: WebSocket | null = null;
    let closed = false;
    let attempt = 0;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let lastSignal = 0;
    const set = (c: Connection) => {
      connRef.current = c;
      setConn(c);
    };
    const signal = () => {
      const now = Date.now();
      if (now - lastSignal < MIN_SIGNAL_GAP_MS) return;
      lastSignal = now;
      cb.current();
    };

    const connect = () => {
      if (closed) return;
      set(attempt === 0 ? "connecting" : "reconnecting");
      try {
        ws = new WebSocket(WS_URL);
      } catch {
        return fail();
      }
      ws.onopen = () => {
        attempt = 0;
        set("live");
        ws?.send(JSON.stringify({ action: "want", data: ["blocks"] }));
        ws?.send(JSON.stringify({ "track-tx": txid }));
      };
      ws.onmessage = (ev) => {
        try {
          const m = JSON.parse(String(ev.data));
          if (m && (m.block || m.txConfirmed || m.txPosition)) signal();
        } catch {
          /* ignore malformed frames */
        }
      };
      ws.onerror = () => ws?.close();
      ws.onclose = () => {
        if (!closed) fail();
      };
    };

    const fail = () => {
      attempt++;
      if (attempt > MAX_WS_ATTEMPTS) return set("polling");
      set("reconnecting");
      retryTimer = setTimeout(connect, backoffDelay(attempt));
    };

    const poll = setInterval(() => {
      if (document.visibilityState === "visible" && connRef.current !== "live") signal();
    }, POLL_INTERVAL_MS);
    const onOnline = () => {
      if (connRef.current === "polling") {
        attempt = 0;
        connect();
      }
    };
    window.addEventListener("online", onOnline);

    // Open sockets block the browser back/forward cache, so release it when the page is hidden and restore on return.
    const onPageHide = () => {
      clearTimeout(retryTimer);
      const w = ws;
      ws = null;
      if (w) {
        w.onclose = null;
        w.close();
      }
    };
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted && !ws && !closed) {
        attempt = 0;
        connect();
      }
    };
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);

    connect();
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      closed = true;
      clearTimeout(retryTimer);
      clearInterval(poll);
      window.removeEventListener("online", onOnline);
      ws?.close();
    };
  }, [txid, enabled]);

  return conn;
}
