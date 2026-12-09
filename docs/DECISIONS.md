# BitLens architecture decisions

1. **Server proxy.** Browser calls `/api/tx/[txid]`; only the server contacts mempool.space (timeout 8s, fixed host, validated with Zod).
2. **Provider interface.** `BlockchainProvider` isolates the data source; mempool.space is one implementation.
3. **bigint satoshis.** All money is bigint; serialized to JSON as decimal strings. No floats in accounting.
4. **Unknown is not zero.** Missing prevouts => input total and fee are `null`; coinbase => fee `null`.
5. **Confirmations** = tip - block height + 1; `null` if the tip is unavailable. Never guessed.
6. **Pure domain layer** (`src/domain`) has no I/O and is unit-tested against real public transactions saved as fixtures in `tests/fixtures`.
7. **Dev deps:** `@types/node` pinned to 24 to satisfy vitest 5 peer range (matches Node 24).
8. **Next.js 16:** route `params` is a Promise; docs in `node_modules/next/dist/docs` are authoritative (see AGENTS.md).
9. **Failover.** `FailoverProvider` tries mempool.space then Blockstream (same Esplora format). NOT_FOUND also falls through, since providers can disagree about new or evicted transactions. `Tx.source` is shown in the UI.
10. **SSR streaming.** The tx page fetches on the server inside Suspense and passes the result to the client, avoiding a client-side fetch waterfall. The API route and SSR share `txService`.
11. **No locale-dependent rendering.** Times are formatted in UTC to avoid server/client hydration mismatches (caught by an e2e console-error guard).
12. **Raw hex integrity.** Verified in the browser with WebCrypto; skipped (and stated) for SegWit serialization.
13. **Known limits:** Vercel adds noindex on the non-custom domain (SEO score); open WebSocket can still block bfcache; rate limiting is per instance.
