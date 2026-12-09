# BitLens session log

## CURRENT STATE
Live at https://bitlens-sthiva.vercel.app. Tier 1 and Tier 2 done: axe a11y clean on all pages, WS reconnection tests, CI, SSR streaming, hydration fix, raw hex + integrity check, script labels, provider failover, OG cards, Learn page. 67 unit + 43 e2e tests pass.

## NEXT STEPS
1. Custom domain (fixes noindex/SEO score). Needs user decision (cost).
2. Durable rate limiting (Upstash). Needs user account.
3. Physical phone check.
4. Optional: Bitcoin Core RPC adapter, witness stripping to verify SegWit TXIDs in-browser.

## LOG
- 2026-12-09 (IST): scaffold + domain + provider + API (milestone 1), pushed.
- 2026-12-09: change detection, explanations, rate limiter, UI, diagram, panels, live status, CSP. Found and fixed: Tailwind loader dropped from next.config, coinbase showing 0.00 sat/vB, mobile grid blowout, layout overflow (water-filling sizes).
- 2026-12-09: Vercel project created after 2FA by user; pushing to trigger first deployment.
- 2026-12-09: shareable deep links (?sel=out:1&mode=advanced), 18 e2e pass. Vercel deploy Ready but behind Vercel Authentication; turning it off was blocked by auto-mode, awaiting user decision.
- 2026-12-09: user approved; Vercel Authentication turned off for bitlens only. Live verification passed.
- 2026-12-09: a11y (axe) clean, WS reconnection tests, CI, SSR streaming of tx page, bfcache fix, stress test.
- 2026-12-09: Tier 1+2 shipped (see decisions 9-13).
