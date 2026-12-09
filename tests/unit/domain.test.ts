import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parseTxid } from "@/domain/txid";
import { formatBtc, formatSats, toSats } from "@/domain/sats";
import { feeRate, vsizeFromWeight } from "@/domain/fees";
import { computeTotals } from "@/domain/aggregate";
import { analyze } from "@/domain/analyze";
import { MempoolTxSchema } from "@/providers/mempool/schema";
import { normalizeMempoolTx } from "@/providers/mempool/normalize";

const load = (txid: string) =>
  normalizeMempoolTx(MempoolTxSchema.parse(JSON.parse(readFileSync(`tests/fixtures/${txid}.json`, "utf8"))));

const FIRST_PAYMENT = "f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16";
const COINBASE_170 = "b1fea52486ce0c62bb442b530a3f0132b826c74e473d1f2c220bfa78111c5082";
const PIZZA = "a1075db55d416d3ca199f55b6084e2115b9345e16c5cf302fc80e9d5fbf5d48d";

describe("parseTxid", () => {
  it("accepts 64 hex chars, trims and lowercases", () => {
    expect(parseTxid(`  ${FIRST_PAYMENT.toUpperCase()}\n`)).toBe(FIRST_PAYMENT);
  });
  it.each(["", "abc", "z".repeat(64), "a".repeat(63), "a".repeat(65)])("rejects %j", (s) => {
    expect(parseTxid(s)).toBeNull();
  });
});

describe("sats", () => {
  it("formats BTC exactly", () => {
    expect(formatBtc(0n)).toBe("0.00000000");
    expect(formatBtc(1n)).toBe("0.00000001");
    expect(formatBtc(2_100_000_000_000_000n)).toBe("21000000.00000000");
    expect(formatBtc(-150n)).toBe("-0.00000150");
  });
  it("groups digits", () => expect(formatSats(1234567n)).toBe("1,234,567"));
  it("rejects invalid amounts", () => {
    expect(() => toSats(1.5)).toThrow();
    expect(() => toSats(-1)).toThrow();
    expect(() => toSats(Number.MAX_SAFE_INTEGER + 2)).toThrow();
  });
});

describe("fees", () => {
  it("vsize is weight/4 rounded up", () => {
    expect(vsizeFromWeight(1100)).toBe(275);
    expect(vsizeFromWeight(1101)).toBe(276);
  });
  it("computes sat/vB with integer rounding", () => {
    expect(feeRate(500n, 250)).toBe("2.00");
    expect(feeRate(1n, 3)).toBe("0.33");
    expect(feeRate(2n, 3)).toBe("0.67");
    expect(feeRate(1n, 0)).toBeNull();
  });
});

describe("real transactions (deterministic fixtures)", () => {
  it("first Bitcoin payment: 50 BTC in, 10 + 40 out, zero fee", () => {
    const tx = load(FIRST_PAYMENT);
    const t = computeTotals(tx);
    expect(t.totalIn).toBe(5_000_000_000n);
    expect(t.totalOut).toBe(5_000_000_000n);
    expect(t.fee).toBe(0n);
    expect(tx.status.state).toBe("confirmed");
    expect(tx.status.state === "confirmed" && tx.status.blockHeight).toBe(170);
  });

  it("coinbase: no input value, fee not derivable", () => {
    const tx = load(COINBASE_170);
    const t = computeTotals(tx);
    expect(t.isCoinbase).toBe(true);
    expect(t.totalIn).toBeNull();
    expect(t.fee).toBeNull();
    expect(tx.inputs[0]?.prevout).toBeNull();
    expect(analyze(tx, 200).feeRate).toBeNull();
  });

  it("pizza tx: 131 inputs sum matches reported fee", () => {
    const tx = load(PIZZA);
    const a = analyze(tx, 900_000);
    expect(tx.inputs).toHaveLength(131);
    expect(a.totals.fee).toBe(99_000_000n);
    expect(a.feeMismatch).toBe(false);
    expect(a.feeRate).toBe(feeRate(99_000_000n, tx.vsize));
  });

  it("missing prevout: value and fee are unknown, never zero", () => {
    const tx = load(FIRST_PAYMENT);
    tx.inputs[0]!.prevout = null;
    const t = computeTotals(tx);
    expect(t.totalIn).toBeNull();
    expect(t.fee).toBeNull();
    expect(t.unknownInputs).toBe(1);
  });

  it("confirmations: tip - height + 1; unknown when tip unavailable", () => {
    const tx = load(FIRST_PAYMENT);
    expect(analyze(tx, 170).confirmations).toBe(1);
    expect(analyze(tx, 179).confirmations).toBe(10);
    expect(analyze(tx, null).confirmations).toBeNull();
  });
});
