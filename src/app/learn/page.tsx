import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How a Bitcoin transaction works",
  description: "A plain-English guide to inputs, outputs, fees, change and confirmations.",
};

const SECTIONS: { id: string; title: string; body: string[] }[] = [
  {
    id: "transaction",
    title: "What is a Bitcoin transaction?",
    body: [
      "A Bitcoin transaction is a signed message that says: take these coins, and lock them to these new owners instead. It has a list of inputs (the coins being spent) and a list of outputs (where they go next).",
      "Bitcoin has no accounts or balances. Your wallet balance is just the sum of all the unspent outputs that only your keys can spend.",
    ],
  },
  {
    id: "inputs",
    title: "Inputs: where the coins come from",
    body: [
      "Each input points at one specific output of an earlier transaction, using that transaction's ID and the output's position number. Together this pair is called an outpoint.",
      "An input must spend an earlier output completely. You cannot spend half of one. That is why change exists.",
      "BitLens lets you follow an input back to the transaction that created it, so you can trace coins through history.",
    ],
  },
  {
    id: "outputs",
    title: "Outputs: where the coins go",
    body: [
      "Each output has an amount and a locking script. The script sets the conditions for spending it later, usually 'provide a signature from the key behind this address'.",
      "An unspent output is called a UTXO (unspent transaction output). The set of all UTXOs is what Bitcoin nodes track.",
    ],
  },
  {
    id: "fees",
    title: "Fees: paying the miner",
    body: [
      "There is no fee field. The fee is whatever is left over: total inputs minus total outputs. The miner who includes the transaction in a block keeps it.",
      "Blocks have limited space, so miners prefer the highest fee per unit of space. That is measured in satoshis per virtual byte (sat/vB). A satoshi is one hundred-millionth of a bitcoin.",
      "Transaction size depends on how many inputs and outputs it has, not on how much money moves. Sending a million dollars can be cheaper than consolidating a hundred small coins.",
    ],
  },
  {
    id: "change",
    title: "Change: the leftover",
    body: [
      "If you spend a 0.5 BTC output to pay 0.1 BTC, the other 0.4 BTC (minus the fee) must go somewhere, so your wallet sends it back to you in a new output called change.",
      "The blockchain does not label change. BitLens only offers educated guesses, always marked as possible, and always with the evidence shown. They can be wrong.",
    ],
  },
  {
    id: "confirmations",
    title: "Confirmations: how final is it?",
    body: [
      "A new transaction waits in the mempool, a holding area of nodes. When a miner includes it in a block it has 1 confirmation. Every block mined on top adds one more.",
      "Each confirmation makes reversing the transaction exponentially harder. Many services treat 6 confirmations as final for large amounts.",
    ],
  },
  {
    id: "scripts",
    title: "Address and script types",
    body: [
      "Addresses starting with 1 are legacy (P2PKH). Starting with 3 are script hashes (P2SH). Starting with bc1q are native SegWit (P2WPKH or P2WSH). Starting with bc1p are Taproot (P2TR).",
      "The very first Bitcoin transactions locked coins straight to a public key (P2PK), which has no address at all.",
    ],
  },
  {
    id: "limits",
    title: "What the blockchain cannot tell you",
    body: [
      "It cannot tell you who owns an address. Addresses are not names, and BitLens never claims to know an owner.",
      "It cannot tell you which output is change, or whether two addresses belong to the same person. Anything that claims to is guessing.",
    ],
  },
];

export default function LearnPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-accent">Learn</p>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">How a Bitcoin transaction works</h1>
      <p className="mt-3 text-muted">The short version, in plain English. Everything here is something you can see for yourself in a real transaction.</p>

      <nav aria-label="On this page" className="mt-8 rounded-lg border border-line bg-surface p-4">
        <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
          {SECTIONS.map((s) => (
            <li key={s.id}><a href={`#${s.id}`} className="text-muted hover:text-text">{s.title}</a></li>
          ))}
        </ul>
      </nav>

      <div className="mt-10 space-y-10">
        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-20">
            <h2 className="text-xl font-medium tracking-tight">{s.title}</h2>
            <div className="mt-3 space-y-3 leading-7 text-muted">
              {s.body.map((p) => <p key={p}>{p}</p>)}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-12 rounded-lg border border-line bg-surface p-5">
        <p className="font-medium">See it on a real transaction</p>
        <p className="mt-1 text-sm text-muted">The first Bitcoin payment ever sent, from block 170 in January 2009: one input, a payment, and change.</p>
        <Link href="/tx/f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16" className="mt-3 inline-block text-sm text-accent hover:underline">Open it in BitLens &rarr;</Link>
      </div>
    </div>
  );
}
