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

import { FailoverProvider } from "@/providers/failover";
import { BlockstreamProvider } from "@/providers/mempool/client";
import { readFileSync } from "node:fs";

const FIRST = "f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16";
const fixture = readFileSync(`tests/fixtures/${FIRST}.json`, "utf8");

describe("FailoverProvider", () => {
  const dead = (async () => { throw new TypeError("down"); }) as typeof fetch;
  const live = (async () => new Response(fixture, { headers: { "content-type": "application/json" } })) as typeof fetch;

  it("uses the primary when it works and reports its name as the source", async () => {
    const f = new FailoverProvider([new MempoolSpaceProvider("https://a.test", live), new BlockstreamProvider("https://b.test", dead)]);
    expect((await f.getTransaction(FIRST)).source).toBe("mempool.space");
  });
  it("falls back to the second provider when the first is down, and says so", async () => {
    const f = new FailoverProvider([new MempoolSpaceProvider("https://a.test", dead), new BlockstreamProvider("https://b.test", live)]);
    expect((await f.getTransaction(FIRST)).source).toBe("blockstream.info");
  });
  it("tries the fallback on NOT_FOUND too, and reports the first error if all fail", async () => {
    const nf = (async () => new Response("", { status: 404 })) as typeof fetch;
    const f = new FailoverProvider([new MempoolSpaceProvider("https://a.test", nf), new BlockstreamProvider("https://b.test", dead)]);
    expect((await code(f.getTransaction(FIRST))).code).toBe("NOT_FOUND");
  });
});

describe("raw hex and fee-estimate parsing", () => {
  it("rejects invalid raw hex from a provider", async () => {
    const f = (async () => new Response("not hex!")) as typeof fetch;
    expect((await code(mk(f).getRawHex(T))).code).toBe("BAD_RESPONSE");
  });
  it("maps Blockstream fee estimates to the shared shape", async () => {
    const f = (async () => Response.json({ "1": 12.4, "3": 8, "6": 5.2, "144": 0.4 })) as typeof fetch;
    expect(await new BlockstreamProvider("https://b.test", f).getRecommendedFees()).toEqual({ fastest: 12, halfHour: 8, hour: 5, economy: 1 });
  });
});
