# BitLens session log

## CURRENT STATE
Milestone 1 done: real TXID -> normalized tx + exact fee + confirmations via `/api/tx/[txid]`. 23 unit tests pass, typecheck + lint clean. No UI yet (default Next template page).

## NEXT STEPS
1. Step B: design tokens, base layout, landing page + search (TXID validation, loading/error states).
2. Step D: SVG/D3 flow visualization.
3. Step E: fee panel, change detection (qualified), beginner/advanced modes.
4. WebSocket status tracking, security headers, Playwright, deploy.

## LOG
- 2026-12-09 (IST): scaffolded Next 16 + TS strict; domain, provider, API route, tests, fixtures (first payment, block 170 coinbase, pizza tx). Verified live against mempool.space (200/400/404).
