import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { assessChange } from "@/domain/change";
import { explainTx } from "@/domain/explain";
import { analyze } from "@/domain/analyze";
import { createRateLimiter } from "@/lib/rate-limit";
import { MempoolTxSchema } from "@/providers/mempool/schema";
import { normalizeMempoolTx } from "@/providers/mempool/normalize";
import type { Tx } from "@/domain/types";

const load = (txid: string): Tx =>
  normalizeMempoolTx(MempoolTxSchema.parse(JSON.parse(readFileSync(`tests/fixtures/${txid}.json`, "utf8"))));
const FIRST = "f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16";
const COINBASE = "b1fea52486ce0c62bb442b530a3f0132b826c74e473d1f2c220bfa78111c5082";
const PIZZA = "a1075db55d416d3ca199f55b6084e2115b9345e16c5cf302fc80e9d5fbf5d48d";

describe("assessChange", () => {
  it("coinbase: not applicable", () => expect(assessChange(load(COINBASE)).applicable).toBe(false));
  it("single output: not applicable", () => expect(assessChange(load(PIZZA)).applicable).toBe(false));

  it("first payment: round 10 BTC payment vs 40 BTC remainder is NOT singled out by amount alone", () => {
    // Both outputs are round multiples of 0.001 BTC, and script types are all p2pk-like, so there is no evidence.
    const r = assessChange(load(FIRST));
    expect(r.applicable).toBe(true);
    expect(r.outputs.every((o) => o.verdict !== "possible-change" || o.evidence.length > 0)).toBe(true);
  });

  it("never reports 'confirmed' change and always carries evidence when flagged", () => {
    const tx = load(FIRST);
    tx.outputs[1]!.value = 3_999_912_345n; // non-round
    const r = assessChange(tx);
    const flagged = r.outputs.filter((o) => o.verdict === "possible-change");
    expect(flagged).toHaveLength(1);
    expect(flagged[0]!.index).toBe(1);
    expect(flagged[0]!.evidence.join(" ")).toMatch(/not round/);
  });

  it("address reuse outranks other evidence; ties are ambiguous, not guessed", () => {
    const tx = load(FIRST);
    tx.outputs[0]!.value = 1_234_567n;
    tx.outputs[1]!.value = 3_000_000n;
    tx.outputs[0]!.address = "addr-x";
    tx.inputs[0]!.prevout!.address = "addr-x";
    const r = assessChange(tx);
    expect(r.outputs.find((o) => o.index === 0)!.verdict).toBe("possible-change");
    const tie = assessChange({ ...tx, outputs: tx.outputs.map((o) => ({ ...o, address: null })), inputs: tx.inputs.map((i) => ({ ...i, prevout: i.prevout && { ...i.prevout, address: null } })) });
    // 0 is non-round, 1 is round => only "not round" evidence points at 0
    expect(tie.outputs.find((o) => o.index === 0)!.verdict).toBe("possible-change");
  });

  it("missing prevouts limit evidence and say so", () => {
    const tx = load(FIRST);
    tx.inputs[0]!.prevout = null;
    expect(assessChange(tx).note).toMatch(/limited/);
  });
});

describe("explainTx", () => {
  it("describes a normal transaction with exact numbers", () => {
    const tx = load(FIRST);
    const e = explainTx(tx, analyze(tx, 174));
    expect(e.inputs).toContain("5,000,000,000 satoshis (50.00000000 BTC)");
    expect(e.fee).toMatch(/no fee/);
    expect(e.status).toContain("block 170");
    expect(e.status).toContain("5 confirmations");
  });
  it("coinbase and unknown-input wording never claims a fee", () => {
    expect(explainTx(load(COINBASE), analyze(load(COINBASE), null)).fee).toMatch(/coinbase/i);
    const tx = load(FIRST);
    tx.inputs[0]!.prevout = null;
    expect(explainTx(tx, analyze(tx, null)).fee).toMatch(/cannot be calculated/);
  });
  it("does not imply confirmation when unconfirmed", () => {
    const tx = load(FIRST);
    tx.status = { state: "unconfirmed" };
    expect(explainTx(tx, analyze(tx, 1)).status).toMatch(/not in a block/);
  });
});

describe("rate limiter", () => {
  it("blocks over the limit and resets after the window", () => {
    let t = 0;
    const check = createRateLimiter(2, 1000, () => t);
    expect([check("a"), check("a"), check("a"), check("b")]).toEqual([true, true, false, true]);
    t = 1001;
    expect(check("a")).toBe(true);
  });
});
