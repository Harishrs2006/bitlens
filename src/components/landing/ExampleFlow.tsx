"use client";
import { useMemo, useState } from "react";
import raw from "@/data/first-payment.json";
import { analyze } from "@/domain/analyze";
import { MempoolTxSchema } from "@/providers/mempool/schema";
import { normalizeMempoolTx } from "@/providers/mempool/normalize";
import { FlowDiagram } from "@/components/flow/FlowDiagram";

/** A REAL historical transaction (block 170, January 2009), bundled so the landing page works offline. */
export function ExampleFlow() {
  const tx = useMemo(() => normalizeMempoolTx(MempoolTxSchema.parse(raw)), []);
  const analysis = useMemo(() => analyze(tx, null), [tx]);
  const [sel, setSel] = useState("out:0");
  return <FlowDiagram tx={tx} analysis={analysis} selectedId={sel} onSelect={setSel} />;
}
