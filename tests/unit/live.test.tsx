// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useLiveStatus, backoffDelay } from "@/hooks/useLiveStatus";

class FakeWS {
  static all: FakeWS[] = [];
  sent: string[] = [];
  closed = false;
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public url: string) { FakeWS.all.push(this); }
  send(d: string) { this.sent.push(d); }
  close() { if (!this.closed) { this.closed = true; this.onclose?.(); } }
  open() { this.onopen?.(); }
  drop() { this.onclose?.(); } // server-side disconnect
  msg(o: unknown) { this.onmessage?.({ data: JSON.stringify(o) }); }
}
const TX = "a".repeat(64);
const last = () => FakeWS.all[FakeWS.all.length - 1]!;

beforeEach(() => {
  vi.useFakeTimers();
  FakeWS.all = [];
  vi.stubGlobal("WebSocket", FakeWS);
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("useLiveStatus", () => {
  it("connects, subscribes to the tx and blocks, and reports live", () => {
    const { result } = renderHook(() => useLiveStatus(TX, vi.fn(), true));
    expect(result.current).toBe("connecting");
    act(() => last().open());
    expect(result.current).toBe("live");
    expect(last().sent.join()).toContain(`"track-tx":"${TX}"`);
    expect(last().sent.join()).toContain("blocks");
  });

  it("signals a refetch on block/confirmation messages, throttled, and ignores junk", () => {
    const onSignal = vi.fn();
    renderHook(() => useLiveStatus(TX, onSignal, true));
    act(() => last().open());
    act(() => { last().onmessage?.({ data: "not json" }); last().msg({ unrelated: 1 }); });
    expect(onSignal).not.toHaveBeenCalled();
    act(() => { last().msg({ block: {} }); last().msg({ txConfirmed: true }); });
    expect(onSignal).toHaveBeenCalledTimes(1); // second is inside the throttle window
    act(() => { vi.advanceTimersByTime(6_000); last().msg({ block: {} }); });
    expect(onSignal).toHaveBeenCalledTimes(2);
  });

  it("reconnects with backoff after a drop and returns to live", () => {
    const { result } = renderHook(() => useLiveStatus(TX, vi.fn(), true));
    act(() => last().open());
    act(() => last().drop());
    expect(result.current).toBe("reconnecting");
    expect(FakeWS.all).toHaveLength(1);
    act(() => { vi.advanceTimersByTime(backoffDelay(1)); });
    expect(FakeWS.all).toHaveLength(2);
    act(() => last().open());
    expect(result.current).toBe("live");
  });

  it("falls back to polling after repeated failures and stops reconnecting", () => {
    const onSignal = vi.fn();
    const { result } = renderHook(() => useLiveStatus(TX, onSignal, true));
    for (let i = 0; i < 6; i++) {
      act(() => last().drop());
      act(() => { vi.advanceTimersByTime(31_000); });
    }
    expect(result.current).toBe("polling");
    const sockets = FakeWS.all.length;
    act(() => { vi.advanceTimersByTime(120_000); });
    expect(FakeWS.all.length).toBe(sockets); // no uncontrolled retry loop
    expect(onSignal).toHaveBeenCalled(); // polling keeps data fresh (capped at one request per 30s)
    // 6 x 31s + 120s of simulated time, one poll per 30s at most
    expect(onSignal.mock.calls.length).toBeLessThanOrEqual(Math.ceil((6 * 31 + 120) / 30));
  });

  it("cleans up on unmount: closes the socket and never reconnects", () => {
    const { unmount } = renderHook(() => useLiveStatus(TX, vi.fn(), true));
    act(() => last().open());
    const ws = last();
    unmount();
    expect(ws.closed).toBe(true);
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(FakeWS.all).toHaveLength(1);
  });

  it("does nothing while disabled", () => {
    renderHook(() => useLiveStatus(TX, vi.fn(), false));
    expect(FakeWS.all).toHaveLength(0);
  });
});
