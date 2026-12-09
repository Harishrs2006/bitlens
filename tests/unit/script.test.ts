import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { decodeOpReturn, scriptInfo } from "@/domain/script";
import { hasWitness, hexToBytes, verifyTxid } from "@/domain/rawtx";

const FIRST = "f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16";

describe("scriptInfo", () => {
  it("names common script types and degrades gracefully", () => {
    expect(scriptInfo("v1_p2tr").label).toMatch(/Taproot/);
    expect(scriptInfo("p2pk").description).toMatch(/earliest/);
    expect(scriptInfo("something_new").label).toBe("something_new");
  });
});

describe("decodeOpReturn", () => {
  it("decodes a short ASCII push", () => {
    const text = "hello";
    const hex = "6a05" + Buffer.from(text).toString("hex");
    expect(decodeOpReturn(hex)).toEqual({ hex: Buffer.from(text).toString("hex"), text });
  });
  it("handles OP_PUSHDATA1 and binary data (no text)", () => {
    const data = "00".repeat(80);
    expect(decodeOpReturn("6a4c50" + data)).toEqual({ hex: data, text: null });
  });
  it("rejects non-OP_RETURN, malformed and truncated scripts", () => {
    expect(decodeOpReturn("76a914")).toBeNull();
    expect(decodeOpReturn("zz")).toBeNull();
    expect(decodeOpReturn("6a05aabb")).toBeNull();
  });
  it("never turns markup into anything but a plain string", () => {
    const d = decodeOpReturn("6a" + "08" + Buffer.from("<b>x</b>").toString("hex"));
    expect(d?.text).toBe("<b>x</b>"); // rendered by React as text, never as HTML
  });
});

describe("raw transaction verification", () => {
  const rawHex = readFileSync(`tests/fixtures/${FIRST}.hex`, "utf8").trim();
  it("the real first-payment hex hashes to its TXID", async () => {
    expect(hasWitness(hexToBytes(rawHex)!)).toBe(false);
    expect(await verifyTxid(rawHex, FIRST)).toEqual({ status: "verified" });
  });
  it("detects tampering", async () => {
    const tampered = rawHex.slice(0, -2) + (rawHex.endsWith("00") ? "01" : "00");
    expect(await verifyTxid(tampered, FIRST)).toEqual({ status: "mismatch" });
    expect(await verifyTxid("nothex", FIRST)).toEqual({ status: "mismatch" });
  });
  it("skips SegWit serialization honestly instead of claiming a result", async () => {
    const r = await verifyTxid("02000000" + "0001" + "00".repeat(20), FIRST);
    expect(r.status).toBe("skipped");
  });
});
