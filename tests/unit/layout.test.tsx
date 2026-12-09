// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { buildFlowItems, layoutFlow, MAX_VISIBLE_PER_SIDE } from "@/components/flow/layout";
import { analyze } from "@/domain/analyze";
import { backoffDelay } from "@/hooks/useLiveStatus";
import { MempoolTxSchema } from "@/providers/mempool/schema";
import { normalizeMempoolTx } from "@/providers/mempool/normalize";
import { FlowDiagram } from "@/components/flow/FlowDiagram";
import type { Tx } from "@/domain/types";

const load = (txid: string): Tx =>
  normalizeMempoolTx(MempoolTxSchema.parse(JSON.parse(readFileSync(`tests/fixtures/${txid}.json`, "utf8"))));
const FIRST = load("f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16");
const PIZZA = load("a1075db55d416d3ca199f55b6084e2115b9345e16c5cf302fc80e9d5fbf5d48d");

afterEach(cleanup);

describe("flow items", () => {
  it("represents the real structure: 1 input, 2 outputs, no fee node for a zero-fee tx", () => {
    const { inputs, outputs } = buildFlowItems(FIRST, analyze(FIRST, null));
    expect(inputs.map((i) => i.id)).toEqual(["in:0"]);
    expect(outputs.map((o) => o.id)).toEqual(["out:0", "out:1"]);
  });
  it("adds an honest fee node when a fee exists", () => {
    const { outputs } = buildFlowItems(PIZZA, analyze(PIZZA, null));
    expect(outputs.at(-1)?.id).toBe("fee");
  });
  it("groups large transactions and keeps the grouped total exact", () => {
    const { inputs } = buildFlowItems(PIZZA, analyze(PIZZA, null));
    expect(inputs).toHaveLength(MAX_VISIBLE_PER_SIDE + 1);
    const total = inputs.reduce((a, i) => a + (i.value ?? 0n), 0n);
    expect(total).toBe(analyze(PIZZA, null).totals.totalIn);
    expect(inputs.at(-1)?.title).toBe("+107 more inputs");
  });
  it("unknown input values stay unknown, not zero", () => {
    const tx = structuredClone(FIRST);
    tx.inputs[0]!.prevout = null;
    expect(buildFlowItems(tx, analyze(tx, null)).inputs[0]?.value).toBeNull();
  });
});

describe("layoutFlow", () => {
  const { inputs, outputs } = buildFlowItems(FIRST, analyze(FIRST, null));
  it("band thickness is proportional to value (40 BTC output is 4x the 10 BTC one)", () => {
    const l = layoutFlow(inputs, outputs, "horizontal", 1000);
    const [a, b] = l.outputs;
    expect(b!.h / a!.h).toBeCloseTo(4, 5);
    expect(l.ribbons).toHaveLength(3);
  });
  it("vertical layout swaps axes and fills a phone width", () => {
    const l = layoutFlow(inputs, outputs, "vertical", 360);
    expect(l.inputs[0]!.y).toBeLessThan(l.center.y);
    expect(l.center.y).toBeLessThan(l.outputs[0]!.y);
    expect(l.width).toBeLessThanOrEqual(360 + 1);
  });
  it("tiny values get a minimum size and the layout reports it", () => {
    const l = layoutFlow(buildFlowItems(PIZZA, analyze(PIZZA, null)).inputs, [], "horizontal", 1000);
    expect(l.hasMinimumSizedNodes).toBe(true);
    for (const b of l.inputs) expect(b.h).toBeGreaterThanOrEqual(46);
  });
});

describe("live status backoff", () => {
  it("doubles and is capped", () => {
    expect([1, 2, 3, 4, 5, 6, 10].map(backoffDelay)).toEqual([1000, 2000, 4000, 8000, 16000, 30000, 30000]);
  });
});

describe("FlowDiagram rendering", () => {
  class RO { observe() {} disconnect() {} unobserve() {} }
  vi.stubGlobal("ResizeObserver", RO);

  it("renders accessible nodes and reports selection by click and keyboard", () => {
    const onSelect = vi.fn();
    render(<FlowDiagram tx={FIRST} analysis={analyze(FIRST, null)} selectedId="tx" onSelect={onSelect} />);
    const out1 = screen.getByRole("button", { name: /^Output 1: .*40.00000000 BTC$/ });
    fireEvent.click(out1);
    expect(onSelect).toHaveBeenCalledWith("out:1");
    fireEvent.keyDown(screen.getByRole("button", { name: /^Input 0: .*50.00000000 BTC$/ }), { key: "Enter" });
    expect(onSelect).toHaveBeenCalledWith("in:0");
    expect(screen.getByRole("button", { name: /^Transaction f4184f/ })).toBeTruthy();
  });
});

import { fitSizes } from "@/components/flow/layout";
describe("fitSizes (water-filling)", () => {
  it("is proportional when nothing is tiny", () => expect(fitSizes([1, 3], 400, 10)).toEqual([100, 300]));
  it("pins tiny items at the minimum and keeps the total within budget", () => {
    const s = fitSizes([1, 1000, 1000], 300, 40);
    expect(s[0]).toBe(40);
    expect(s[1]! + s[2]! + 40).toBeCloseTo(300, 5);
  });
  it("unknown (zero) values get the minimum", () => expect(fitSizes([0, 5], 100, 20)[0]).toBe(20));
});

describe("very large transactions stay bounded and fast", () => {
  it("2,000 outputs and 1,500 inputs produce a bounded diagram quickly", () => {
    const tx = structuredClone(PIZZA);
    const out0 = tx.outputs[0]!;
    tx.outputs = Array.from({ length: 2000 }, (_, i) => ({ ...out0, index: i, value: BigInt(1000 + i) }));
    const in0 = tx.inputs[0]!;
    tx.inputs = Array.from({ length: 1500 }, (_, i) => ({ ...in0, index: i }));
    const t0 = performance.now();
    const a = analyze(tx, null);
    const { inputs, outputs } = buildFlowItems(tx, a);
    const l = layoutFlow(inputs, outputs, "horizontal", 1000);
    const ms = performance.now() - t0;
    expect(inputs).toHaveLength(MAX_VISIBLE_PER_SIDE + 1);
    expect(outputs.length).toBeLessThanOrEqual(MAX_VISIBLE_PER_SIDE + 2); // + group + fee
    expect(l.ribbons.length).toBe(inputs.length + outputs.length);
    expect(ms).toBeLessThan(500);
    // the grouped node carries the exact remaining total
    const grouped = outputs.find((o) => o.id === "group:out")!;
    const expected = tx.outputs.slice(MAX_VISIBLE_PER_SIDE).reduce((s, o) => s + o.value, 0n);
    expect(grouped.value).toBe(expected);
  });
});
