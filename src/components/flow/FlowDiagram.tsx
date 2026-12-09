"use client";
import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Analysis } from "@/domain/analyze";
import type { Tx } from "@/domain/types";
import { shortHash } from "@/lib/format";
import { buildFlowItems, layoutFlow, type Box, type FlowItem, type ItemKind, type Orientation } from "./layout";

const MOBILE_BREAKPOINT_PX = 720;
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2;
const ZOOM_STEP = 0.25;

const COLORS: Record<ItemKind | "center", { stroke: string; ribbon: string }> = {
  in: { stroke: "var(--input)", ribbon: "var(--input)" },
  "group-in": { stroke: "var(--input)", ribbon: "var(--input)" },
  out: { stroke: "var(--accent)", ribbon: "var(--accent)" },
  "group-out": { stroke: "var(--accent)", ribbon: "var(--accent)" },
  fee: { stroke: "var(--fee)", ribbon: "var(--fee)" },
  center: { stroke: "var(--text)", ribbon: "var(--text)" },
};

interface Props {
  tx: Tx;
  analysis: Analysis;
  selectedId: string;
  onSelect: (id: string) => void;
}

export function FlowDiagram({ tx, analysis, selectedId, onSelect }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1000);
  const [zoom, setZoom] = useState(1);
  const [hover, setHover] = useState<string | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const orientation: Orientation = width < MOBILE_BREAKPOINT_PX ? "vertical" : "horizontal";
  const { inputs, outputs } = useMemo(() => buildFlowItems(tx, analysis), [tx, analysis]);
  const layout = useMemo(() => layoutFlow(inputs, outputs, orientation, width), [inputs, outputs, orientation, width]);
  const items = useMemo(() => new Map<string, FlowItem>([...inputs, ...outputs].map((i) => [i.id, i])), [inputs, outputs]);

  // Drag-to-pan with a mouse. Touch uses native scrolling.
  const drag = useRef<{ x: number; y: number; sl: number; st: number } | null>(null);
  const active = hover ?? selectedId;
  const dimmed = (id: string) => active !== "tx" && active !== id;

  const renderNode = (b: Box, k: number, kind: ItemKind, item: FlowItem) => {
    const c = COLORS[kind];
    const selected = selectedId === item.id;
    const vertical = orientation === "vertical";
    const title = vertical && !item.title.includes(" ") ? shortHash(item.title, 6, 4) : item.title;
    return (
      <motion.g
        key={item.id}
        initial={{ opacity: 0 }}
        animate={{ opacity: dimmed(item.id) && hover ? 0.55 : 1 }}
        transition={{ duration: 0.25, delay: Math.min(k * 0.015, 0.3) }}
        role="button"
        tabIndex={0}
        aria-label={`${item.name}: ${title} ${item.amount}`}
        aria-pressed={selected}
        className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-[3]"
        onClick={() => onSelect(item.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect(item.id);
          }
        }}
        onPointerEnter={() => setHover(item.id)}
        onPointerLeave={() => setHover(null)}
      >
        <rect
          x={b.x}
          y={b.y}
          width={b.w}
          height={b.h}
          rx={6}
          fill={selected ? "var(--surface-2)" : "var(--surface)"}
          stroke={c.stroke}
          strokeWidth={selected ? 2 : 1}
          strokeOpacity={selected ? 1 : 0.55}
          strokeDasharray={item.value === null ? "4 3" : kind === "fee" ? "5 3" : undefined}
        />
        <text aria-hidden="true" className="font-mono">
          <tspan x={b.x + 10} y={b.y + b.h / 2 - 4} fontSize={11} fill="var(--muted)">{title}</tspan>
          {" "}
          <tspan x={b.x + 10} y={b.y + b.h / 2 + 12} fontSize={12} fill="var(--text)">{item.amount}</tspan>
        </text>
      </motion.g>
    );
  };

  const c = layout.center;
  const centerSelected = selectedId === "tx";
  const caption = `Transaction ${shortHash(tx.txid)} with ${tx.inputs.length} input${tx.inputs.length === 1 ? "" : "s"} and ${tx.outputs.length} output${tx.outputs.length === 1 ? "" : "s"}`;

  return (
    <div className="rounded-lg border border-line bg-surface">
      <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
        <div className="flex items-center gap-4 text-xs text-muted">
          <span className="flex items-center gap-1.5"><i className="inline-block h-2 w-2 rounded-sm bg-input" />Inputs</span>
          <span className="flex items-center gap-1.5"><i className="inline-block h-2 w-2 rounded-sm bg-accent" />Outputs</span>
          {outputs.some((o) => o.kind === "fee") && <span className="flex items-center gap-1.5"><i className="inline-block h-2 w-2 rounded-sm bg-fee" />Miner fee</span>}
        </div>
        <div className="flex items-center gap-1" role="group" aria-label="Zoom">
          <button type="button" aria-label="Zoom out" disabled={zoom <= ZOOM_MIN} onClick={() => setZoom((z) => Math.max(ZOOM_MIN, z - ZOOM_STEP))} className="h-7 w-7 rounded border border-line text-muted hover:text-text disabled:opacity-40"><span aria-hidden="true">&minus;</span></button>
          <button type="button" aria-label={`${Math.round(zoom * 100)}% zoom, reset to 100%`} onClick={() => setZoom(1)} className="h-7 min-w-12 rounded border border-line px-2 text-xs text-muted hover:text-text">{Math.round(zoom * 100)}%</button>
          <button type="button" aria-label="Zoom in" disabled={zoom >= ZOOM_MAX} onClick={() => setZoom((z) => Math.min(ZOOM_MAX, z + ZOOM_STEP))} className="h-7 w-7 rounded border border-line text-muted hover:text-text disabled:opacity-40"><span aria-hidden="true">+</span></button>
        </div>
      </div>

      <div
        ref={wrapRef}
        className="max-h-[75vh] overflow-auto"
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || (e.target as Element).closest("[role=button]")) return;
          const el = wrapRef.current!;
          drag.current = { x: e.clientX, y: e.clientY, sl: el.scrollLeft, st: el.scrollTop };
          el.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          wrapRef.current!.scrollLeft = d.sl - (e.clientX - d.x);
          wrapRef.current!.scrollTop = d.st - (e.clientY - d.y);
        }}
        onPointerUp={() => (drag.current = null)}
      >
        <svg
          role="group"
          aria-label={caption}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          width={layout.width * zoom}
          height={layout.height * zoom}
          className="block select-none"
        >
          <title>{caption}</title>
          {/* Ribbons first so nodes sit on top */}
          {layout.ribbons.map((r) => {
            const kind = items.get(r.itemId)!.kind;
            const on = !hover || hover === r.itemId || selectedId === r.itemId;
            return (
              <motion.path
                key={r.id}
                d={r.d}
                fill={COLORS[kind].ribbon}
                initial={{ opacity: 0 }}
                animate={{ opacity: selectedId === r.itemId || hover === r.itemId ? 0.5 : on ? 0.2 : 0.07 }}
                transition={{ duration: 0.2 }}
                pointerEvents="none"
              />
            );
          })}
          {layout.inputs.map((b, k) => renderNode(b, k, items.get(b.id)!.kind, items.get(b.id)!))}
          {layout.outputs.map((b, k) => renderNode(b, k, items.get(b.id)!.kind, items.get(b.id)!))}

          <g
            role="button"
            tabIndex={0}
            aria-label={`Transaction ${tx.txid}`}
            aria-pressed={centerSelected}
            className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-[3]"
            onClick={() => onSelect("tx")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect("tx");
              }
            }}
          >
            <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={8} fill="var(--surface-2)" stroke={COLORS.center.stroke} strokeOpacity={centerSelected ? 1 : 0.4} strokeWidth={centerSelected ? 2 : 1} />
            {orientation === "horizontal" ? (
              <text transform={`translate(${c.x + c.w / 2 + 4} ${c.y + c.h / 2}) rotate(-90)`} textAnchor="middle" fontSize={12} letterSpacing={3} fill="var(--muted)" className="font-mono">
                TRANSACTION
              </text>
            ) : (
              <text x={c.x + c.w / 2} y={c.y + c.h / 2 + 4} textAnchor="middle" fontSize={12} letterSpacing={3} fill="var(--muted)" className="font-mono">
                TRANSACTION
              </text>
            )}
          </g>
        </svg>
      </div>

      <p className="border-t border-line px-3 py-2 text-xs text-faint">
        {layout.hasMinimumSizedNodes
          ? "Band thickness is proportional to value. Very small or unknown amounts are drawn at a minimum size so they stay visible. "
          : "Band thickness is proportional to value. "}
        Select any node for details.
        {tx.inputs.length > 24 || tx.outputs.length > 24 ? " Large transaction: smaller items are grouped; see the full list in Advanced mode." : ""}
      </p>
    </div>
  );
}
