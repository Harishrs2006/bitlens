import { describe, expect, it } from "vitest";
import { MempoolSpaceProvider } from "@/providers/mempool/client";
import { ProviderError } from "@/lib/errors";

const T = "a".repeat(64);
const mk = (impl: typeof fetch) => new MempoolSpaceProvider("https://example.test/api", impl);
const code = async (p: Promise<unknown>) => (await p.catch((e: ProviderError) => e)) as ProviderError;

describe("MempoolSpaceProvider error handling", () => {
  it("maps 404", async () => {
    expect((await code(mk(async () => new Response("", { status: 404 })).getTransaction(T))).code).toBe("NOT_FOUND");
  });
  it("maps 429", async () => {
    expect((await code(mk(async () => new Response("", { status: 429 })).getTransaction(T))).code).toBe("RATE_LIMITED");
  });
  it("maps 500", async () => {
    expect((await code(mk(async () => new Response("", { status: 500 })).getTransaction(T))).code).toBe("UNAVAILABLE");
  });
  it("maps network failure", async () => {
    const f = (async () => { throw new TypeError("fail"); }) as typeof fetch;
    expect((await code(mk(f).getTransaction(T))).code).toBe("UNAVAILABLE");
  });
  it("maps timeout", async () => {
    const f = (async () => { throw new DOMException("t", "TimeoutError"); }) as typeof fetch;
    expect((await code(mk(f).getTransaction(T))).code).toBe("TIMEOUT");
  });
  it("rejects malformed provider data", async () => {
    const f = (async () => Response.json({ nope: true })) as typeof fetch;
    expect((await code(mk(f).getTransaction(T))).code).toBe("BAD_RESPONSE");
  });
  it("rejects bad tip height", async () => {
    const f = (async () => new Response("abc")) as typeof fetch;
    expect((await code(mk(f).getTipHeight())).code).toBe("BAD_RESPONSE");
  });
});
