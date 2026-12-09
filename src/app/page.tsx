import Link from "next/link";
import { SearchBox } from "@/components/search/SearchBox";
import { ExampleFlow } from "@/components/landing/ExampleFlow";

const EXAMPLES = [
  { txid: "f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16", title: "The first Bitcoin payment", note: "Block 170, January 2009. 10 BTC sent, 40 BTC returned as change." },
  { txid: "a1075db55d416d3ca199f55b6084e2115b9345e16c5cf302fc80e9d5fbf5d48d", title: "The pizza transaction", note: "131 inputs merged into one output. Shows how large transactions are grouped." },
  { txid: "b1fea52486ce0c62bb442b530a3f0132b826c74e473d1f2c220bfa78111c5082", title: "A coinbase transaction", note: "How new bitcoin is created as a block reward. It has no real inputs." },
];

const FEATURES = [
  ["Follow the flow", "Every input, output and the miner fee drawn as a diagram, sized by value. Select anything to inspect it."],
  ["Plain English or raw data", "Switch between a beginner explanation and the full technical view (scripts, witness data, JSON) without losing your place."],
  ["Honest about what it knows", "If the blockchain cannot tell us something, such as who owns an address or which output is change, BitLens says so."],
];

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto max-w-4xl px-4 pb-14 pt-16 text-center sm:px-6 sm:pt-24">
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-accent">Bitcoin transaction explorer</p>
          <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-6xl">See inside every Bitcoin transaction.</h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-muted sm:text-lg">
            Paste a transaction ID. BitLens fetches the real transaction from the Bitcoin network and shows where the coins came from, where they went, and what the miner was paid.
          </p>
          <div className="mx-auto mt-8 max-w-2xl text-left"><SearchBox /></div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6" aria-labelledby="demo-h">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="demo-h" className="text-lg font-medium tracking-tight">What you will see</h2>
          <p className="text-xs text-faint">Example: a real transaction from Bitcoin&apos;s history (block 170), not live data.</p>
        </div>
        <ExampleFlow />
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
        <dl className="grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-3">
          {FEATURES.map(([t, d]) => (
            <div key={t} className="bg-surface p-5">
              <dt className="font-medium">{t}</dt>
              <dd className="mt-1.5 text-sm leading-6 text-muted">{d}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6" aria-labelledby="ex-h">
        <h2 id="ex-h" className="mb-1 text-lg font-medium tracking-tight">Try an example</h2>
        <p className="mb-4 text-sm text-muted">Real public transactions. Opening one fetches it live.</p>
        <ul className="grid gap-3 md:grid-cols-3">
          {EXAMPLES.map((e) => (
            <li key={e.txid}>
              <Link href={`/tx/${e.txid}`} className="block h-full rounded-lg border border-line bg-surface p-4 transition-colors hover:border-line-strong">
                <span className="mb-2 inline-block rounded border border-line px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-faint">Example</span>
                <span className="block font-medium">{e.title}</span>
                <span className="mt-1 block text-sm text-muted">{e.note}</span>
                <span className="mt-3 block truncate font-mono text-xs text-faint">{e.txid}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
