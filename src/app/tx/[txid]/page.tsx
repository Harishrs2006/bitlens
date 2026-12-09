import type { Metadata } from "next";
import { parseTxid } from "@/domain/txid";
import { shortHash } from "@/lib/format";
import { TxExplorer } from "@/components/TxExplorer";
import { SearchBox } from "@/components/search/SearchBox";

export async function generateMetadata({ params }: PageProps<"/tx/[txid]">): Promise<Metadata> {
  const txid = parseTxid((await params).txid);
  return { title: txid ? `Transaction ${shortHash(txid)}` : "Invalid transaction ID" };
}

export default async function TxPage({ params }: PageProps<"/tx/[txid]">) {
  const raw = (await params).txid;
  const txid = parseTxid(raw);
  if (!txid)
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <h1 className="text-xl font-semibold">That is not a valid transaction ID</h1>
        <p className="mt-2 text-muted">A TXID is exactly 64 characters using only 0-9 and a-f.</p>
        <div className="mt-8"><SearchBox /></div>
      </div>
    );
  return <TxExplorer key={txid} txid={txid} />;
}
