# RSI Release Checklist (Feature Branch → Candidate)

- [x] **Branch Guard:** Executed strictly on `feat/rsi-case-dashboard-ui` (rollback tag `baseline-v1.1-start` created at `007f8ec`). NOT merged into `main`.
- [x] **Modular CSS Build:** `styles/*.css` (11 files) validated & minified into `assets/css/rsi.min.css` (`13,756` bytes, SHA-256 `33726a19acb5`, zero source maps).
- [x] **HTML Links Updated:** `index.html` references `assets/css/rsi.min.css?v=1.1.0` and `core.min.js?v=4.0.0`.
- [x] **JavaScript Obfuscation:** `private/ai/home/core.js` obfuscated via `javascript-obfuscator` (`--compact true --string-array true --string-array-encoding base64`) into `core.min.js` (`807,352` bytes).
- [x] **Post-Obfuscation Tests Passed:** All 8 automated test suites (`audit_site.js`, `smoke.js`, `test_scenario_router.js`, `test_minified.js`, `test_full_spec.js`, `test_tos_guardrails.js`, `test_phase1b_restructure.js`, `test_master_plan_v11.js`) + `npx impeccable detect index.html` exited cleanly with `0` failures.
- [x] **Cloudflare Live Verification:** Inspected `alberopbr` (`f378fd55-7cbb-45b2-850a-0aa2e263aaa7`) via `wrangler` and HTTP `GET /?action=netinfo` (`200 OK`); preserved unchanged.
- [x] **Zero Secrets Check:** Verified no API keys, `.env`, or `private/` files are tracked by Git (`.gitignore` intact).
- [ ] **Final Promotion:** User visual review & manual approval required before merging `feat/rsi-case-dashboard-ui` into `main` (GitHub Pages).

### Rollback Procedure
- Git frontend rollback: `git reset --hard baseline-v1.1-start` (or `git revert HEAD` on branch).
- Cloudflare Worker rollback (if ever needed later): `npx wrangler rollback` to prior version `a5a41e5b-7b20-4e53-ab30-5244d0dc5d04`.
