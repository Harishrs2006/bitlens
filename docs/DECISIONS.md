# BitLens architecture decisions

1. **Server proxy.** Browser calls `/api/tx/[txid]`; only the server contacts mempool.space (timeout 8s, fixed host, validated with Zod).
2. **Provider interface.** `BlockchainProvider` isolates the data source; mempool.space is one implementation.
3. **bigint satoshis.** All money is bigint; serialized to JSON as decimal strings. No floats in accounting.
4. **Unknown is not zero.** Missing prevouts => input total and fee are `null`; coinbase => fee `null`.
5. **Confirmations** = tip - block height + 1; `null` if the tip is unavailable. Never guessed.
6. **Pure domain layer** (`src/domain`) has no I/O and is unit-tested against real public transactions saved as fixtures in `tests/fixtures`.
7. **Dev deps:** `@types/node` pinned to 24 to satisfy vitest 5 peer range (matches Node 24).
8. **Next.js 16:** route `params` is a Promise; docs in `node_modules/next/dist/docs` are authoritative (see AGENTS.md).
