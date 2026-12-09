# BitLens session log

## CURRENT STATE
Full app built and verified locally: landing page, search, tx analysis page with flow diagram, fee/confirmation/change panels, beginner + advanced modes, live status, security headers. 47 unit/component tests + 16 Playwright e2e tests (desktop + mobile) pass; lint, typecheck, production build clean. Repo: github.com/Harishrs2006/bitlens (main).

## NEXT STEPS
1. DONE: deployed and public at https://bitlens-sthiva.vercel.app (verified live: real tx data, WebSocket "Live", CSP clean, deep links). Remaining ideas: Bitcoin Core RPC adapter, physical-phone check, custom domain.
2. Manual polish pass in a real browser (touch interactions, dark-mode contrast audit).
3. Optional: Bitcoin Core RPC adapter. (Deep links via ?sel=&mode= done.)

## LOG
- 2026-12-09 (IST): scaffold + domain + provider + API (milestone 1), pushed.
- 2026-12-09: change detection, explanations, rate limiter, UI, diagram, panels, live status, CSP. Found and fixed: Tailwind loader dropped from next.config, coinbase showing 0.00 sat/vB, mobile grid blowout, layout overflow (water-filling sizes).
- 2026-12-09: Vercel project created after 2FA by user; pushing to trigger first deployment.
- 2026-12-09: shareable deep links (?sel=out:1&mode=advanced), 18 e2e pass. Vercel deploy Ready but behind Vercel Authentication; turning it off was blocked by auto-mode, awaiting user decision.
- 2026-12-09: user approved; Vercel Authentication turned off for bitlens only. Live verification passed.
- 2026-12-09: a11y (axe) clean, WS reconnection tests, CI, SSR streaming of tx page, bfcache fix, stress test.
