import { formatBtc } from "@/domain/sats";
import type { Analysis } from "@/domain/analyze";
import type { Tx } from "@/domain/types";
import { shortHash } from "@/lib/format";

export type Orientation = "horizontal" | "vertical";
export type ItemKind = "in" | "out" | "fee" | "group-in" | "group-out";

export interface FlowItem {
  id: string; // "in:0" | "out:1" | "fee" | "group:in" | "group:out"
  kind: ItemKind;
  title: string;
  amount: string; // display string
  value: bigint | null; // null = unknown
  ariaLabel: string;
}

/** Above this many nodes per side, the smallest remainder is grouped to keep the diagram readable. */
export const MAX_VISIBLE_PER_SIDE = 24;

const label = (addr: string | null, type: string) => (addr ? shortHash(addr, 8, 6) : type === "op_return" ? "OP_RETURN (data)" : `Script: ${type}`);

function group(kind: "in" | "out", rest: FlowItem[]): FlowItem {
  const known = rest.every((r) => r.value !== null);
  const sum = rest.reduce<bigint>((a, r) => a + (r.value ?? 0n), 0n);
  const noun = kind === "in" ? "inputs" : "outputs";
  return {
    id: `group:${kind}`,
    kind: kind === "in" ? "group-in" : "group-out",
    title: `+${rest.length} more ${noun}`,
    amount: known ? `${formatBtc(sum)} BTC` : "value unknown",
    value: known ? sum : null,
    ariaLabel: `${rest.length} more ${noun}${known ? `, ${formatBtc(sum)} bitcoin in total` : ""}`,
  };
}

/** Turns a normalized transaction into diagram items. Limits node count; nothing is invented. */
export function buildFlowItems(tx: Tx, a: Analysis): { inputs: FlowItem[]; outputs: FlowItem[] } {
  let inputs: FlowItem[] = tx.inputs.map((i) => ({
    id: `in:${i.index}`,
    kind: "in" as const,
    title: i.isCoinbase ? "Coinbase (new coins)" : label(i.prevout?.address ?? null, i.prevout?.scriptType ?? "unknown"),
    amount: i.prevout ? `${formatBtc(i.prevout.value)} BTC` : i.isCoinbase ? "newly created" : "value unknown",
    value: i.prevout ? i.prevout.value : null,
    ariaLabel: `Input ${i.index}${i.prevout ? `, ${formatBtc(i.prevout.value)} bitcoin` : ", value unknown"}`,
  }));
  let outputs: FlowItem[] = tx.outputs.map((o) => ({
    id: `out:${o.index}`,
    kind: "out" as const,
    title: label(o.address, o.scriptType),
    amount: `${formatBtc(o.value)} BTC`,
    value: o.value,
    ariaLabel: `Output ${o.index}, ${formatBtc(o.value)} bitcoin`,
  }));

  if (inputs.length > MAX_VISIBLE_PER_SIDE) inputs = [...inputs.slice(0, MAX_VISIBLE_PER_SIDE), group("in", inputs.slice(MAX_VISIBLE_PER_SIDE))];
  if (outputs.length > MAX_VISIBLE_PER_SIDE) outputs = [...outputs.slice(0, MAX_VISIBLE_PER_SIDE), group("out", outputs.slice(MAX_VISIBLE_PER_SIDE))];

  const fee = a.totals.fee;
  if (fee !== null && fee > 0n)
    outputs.push({ id: "fee", kind: "fee", title: "Miner fee", amount: `${formatBtc(fee)} BTC`, value: fee, ariaLabel: `Miner fee, ${formatBtc(fee)} bitcoin` });
  return { inputs, outputs };
}

// ---- geometry -------------------------------------------------------------------------------

export interface Box { id: string; x: number; y: number; w: number; h: number }
export interface Ribbon { id: string; itemId: string; d: string }
export interface Layout {
  width: number;
  height: number;
  inputs: Box[];
  outputs: Box[];
  center: Box;
  ribbons: Ribbon[];
  orientation: Orientation;
  /** True if any node was drawn larger than its true proportion because the value is tiny or unknown. */
  hasMinimumSizedNodes: boolean;
}

const GAP = 10; // space between nodes on the same side
const PAD = 16;
const PROPORTIONAL_PX = 360; // pixels given to the larger side's total value
const H = { nodeW: 224, nodeMinH: 46, centerW: 56, minWidth: 720 };
const V = { nodeH: 54, nodeMinW: 136, centerH: 44, rowGap: 120, minProportionalPx: 280 };

/**
 * Water-filling: size items proportionally to their value within `budget`, but never below `min`.
 * Items that would be too small are pinned at `min` and the others are rescaled so the total still fits.
 */
export function fitSizes(values: number[], budget: number, min: number): number[] {
  const out = values.map(() => min);
  let free = values.map((_, i) => i);
  let left = budget;
  for (;;) {
    const total = free.reduce((a, i) => a + values[i]!, 0);
    if (total <= 0) return out;
    const pinned = free.filter((i) => (values[i]! / total) * Math.max(left, 0) < min);
    if (pinned.length === 0) {
      for (const i of free) out[i] = (values[i]! / total) * left;
      return out;
    }
    left -= pinned.length * min;
    free = free.filter((i) => !pinned.includes(i));
  }
}

export function layoutFlow(inputs: FlowItem[], outputs: FlowItem[], orientation: Orientation, containerWidth: number): Layout {
  const horizontal = orientation === "horizontal";
  const nodeMain = horizontal ? H.nodeW : V.nodeH;
  const nodeMin = horizontal ? H.nodeMinH : V.nodeMinW;
  const centerMain = horizontal ? H.centerW : V.centerH;
  // On narrow screens the flow fills the width so a simple transaction needs no sideways scrolling.
  const propPx = horizontal ? PROPORTIONAL_PX : Math.max(V.minProportionalPx, containerWidth - PAD * 2);

  const knownTotal = (items: FlowItem[]) => items.reduce((a, i) => a + Number(i.value ?? 0n), 0); // pixels only; display uses exact bigint
  const maxTotal = Math.max(knownTotal(inputs), knownTotal(outputs), 1);

  let hasMin = false;
  const sizes = (items: FlowItem[]) => {
    // Each side gets a share of the pixel budget equal to its share of the larger side (one common scale).
    const budget = Math.max(0, propPx - GAP * Math.max(0, items.length - 1)) * (knownTotal(items) / maxTotal);
    const s = fitSizes(items.map((i) => Number(i.value ?? 0n)), budget, nodeMin);
    items.forEach((it, k) => {
      if (it.value === null || s[k]! <= nodeMin + 1e-9) hasMin = true;
    });
    return s;
  };
  const inS = sizes(inputs);
  const outS = sizes(outputs);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const span = (a: number[]) => sum(a) + GAP * Math.max(0, a.length - 1);
  const cross = Math.max(span(inS), span(outS), sum(inS), sum(outS));

  const mainTotal = horizontal ? Math.max(containerWidth, H.minWidth) : nodeMain * 2 + centerMain + V.rowGap * 2;
  const crossTotal = Math.max(cross, horizontal ? 0 : containerWidth - PAD * 2) + PAD * 2;

  const place = (m: number, c: number, mS: number, cS: number) => (horizontal ? { x: m, y: c, w: mS, h: cS } : { x: c, y: m, w: cS, h: mS });
  const pt = (m: number, c: number): [number, number] => (horizontal ? [m, c] : [c, m]);

  const col = (items: FlowItem[], s: number[], m: number): Box[] => {
    let c = PAD + (cross - span(s)) / 2;
    return items.map((it, k) => {
      const b = { id: it.id, ...place(m, c, nodeMain, s[k]!) };
      c += s[k]! + GAP;
      return b;
    });
  };
  const mIn = 0;
  const mOut = mainTotal - nodeMain;
  const mCenter = (mainTotal - centerMain) / 2;
  const inBoxes = col(inputs, inS, mIn);
  const outBoxes = col(outputs, outS, mOut);
  const center = { id: "tx", ...place(mCenter, PAD, centerMain, cross) };

  const ribbons: Ribbon[] = [];
  const ribbon = (items: FlowItem[], s: number[], side: "in" | "out") => {
    let c1 = PAD + (cross - sum(s)) / 2; // slices stacked flush inside the center node
    let c0 = PAD + (cross - span(s)) / 2;
    items.forEach((it, k) => {
      const t = s[k]!;
      const mA = side === "in" ? mIn + nodeMain : mCenter + centerMain;
      const mB = side === "in" ? mCenter : mOut;
      const [cA, cB] = side === "in" ? [c0, c1] : [c1, c0];
      const mid = (mA + mB) / 2;
      const p = (m: number, c: number) => pt(m, c).join(" ");
      const d = `M${p(mA, cA)} C${p(mid, cA)} ${p(mid, cB)} ${p(mB, cB)} L${p(mB, cB + t)} C${p(mid, cB + t)} ${p(mid, cA + t)} ${p(mA, cA + t)} Z`;
      ribbons.push({ id: `r:${it.id}`, itemId: it.id, d });
      c0 += t + GAP;
      c1 += t;
    });
  };
  ribbon(inputs, inS, "in");
  ribbon(outputs, outS, "out");

  return {
    width: horizontal ? mainTotal : crossTotal,
    height: horizontal ? cross + PAD * 2 : mainTotal,
    inputs: inBoxes,
    outputs: outBoxes,
    center,
    ribbons,
    orientation,
    hasMinimumSizedNodes: hasMin,
  };
}
