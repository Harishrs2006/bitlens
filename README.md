# BitLens

**See inside every Bitcoin transaction.**

Paste a Bitcoin transaction ID and BitLens fetches the real transaction, then shows where the coins came from, where they went and what the miner was paid, as an interactive diagram with plain-English and developer views.

## Features
- Interactive input to transaction to output flow diagram (SVG, proportional bands, keyboard accessible, zoom and pan, vertical layout on phones, grouping for huge transactions)
- Exact accounting in integer satoshis (`bigint`), never floats
- Fee analysis (sat, BTC, sat/vB, vsize, weight) with current network estimates
- Live confirmation tracking (WebSocket, with backoff and a capped polling fallback)
- Qualified change detection: only ever "possible change", always with evidence and a caveat
- Beginner and Advanced modes (scripts, witness, sequence, outpoints, JSON with copy)
- Honest about unknowns: missing input values and coinbase fees are shown as unavailable, never as zero

## Run it
```bash
npm install
npm run dev          # http://localhost:3000
npm test             # unit + component tests
npm run build && npm run test:e2e   # Playwright (uses a local mock provider, no network)
```

## Architecture
```
Browser -> /api/tx/[txid] (validate, rate limit, timeout) -> BlockchainProvider -> mempool.space
```
- `src/domain`: pure, tested logic (TXID, sats, fees, totals, change heuristics, explanations)
- `src/providers`: `BlockchainProvider` interface and the mempool.space adapter (Zod-validated)
- `src/components`: diagram layout engine (`flow/layout.ts`, pure and tested) and UI
- Decisions are recorded in `docs/DECISIONS.md`

## Security
Server-side proxy with a fixed provider host, request timeouts, input validation, in-memory rate limiting (best effort per instance), a strict CSP and other security headers, no HTML rendering of chain data, no analytics, and no private keys or wallet access.

## Limits
Change detection is heuristic. Address ownership cannot be known. Data accuracy depends on mempool.space.
