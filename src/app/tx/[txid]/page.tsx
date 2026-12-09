import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { parseTxid } from "@/domain/txid";
import { shortHash } from "@/lib/format";
import { allowRequest } from "@/lib/provider";
import { fetchTxResult } from "@/lib/txService";
import { TxExplorer, type InitialTx } from "@/components/TxExplorer";
import { TxSkeleton } from "@/components/TxSkeleton";
import { SearchBox } from "@/components/search/SearchBox";

export async function generateMetadata({ params }: PageProps<"/tx/[txid]">): Promise<Metadata> {
  const txid = parseTxid((await params).txid);
  return { title: txid ? `Transaction ${shortHash(txid)}` : "Invalid transaction ID" };
}

/** Fetches on the server so the first paint already contains the real transaction. */
async function TxLoader({ txid }: { txid: string }) {
  let initial: InitialTx | null = null;
  if (allowRequest(await headers())) {
    const r = await fetchTxResult(txid);
    initial = r.ok ? { ok: true, json: r.json } : { ok: false, code: r.code, message: r.message };
  } // if rate limited, fall back to the client, which shows the proper rate-limit message
  return <TxExplorer key={txid} txid={txid} initial={initial} />;
}

export default async function TxPage({ params }: PageProps<"/tx/[txid]">) {
  const txid = parseTxid((await params).txid);
  if (!txid)
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <h1 className="text-xl font-semibold">That is not a valid transaction ID</h1>
        <p className="mt-2 text-muted">A TXID is exactly 64 characters using only 0-9 and a-f.</p>
        <div className="mt-8"><SearchBox /></div>
      </div>
    );
  return (
    <Suspense fallback={<TxSkeleton label={`Fetching transaction ${shortHash(txid)} from the Bitcoin network`} />}>
      <TxLoader txid={txid} />
    </Suspense>
  );
}
