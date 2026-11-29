# REGRESSION TEST REPORT

**Build Command:** `npm run build:production` (`node private/build_css.js && node private/integrate_full.js`)  
**Environment:** Windows PowerShell + Node v24.22.1 + JSDOM `28.1.0` + `node:sqlite` + `javascript-obfuscator@5.11.0`

## Executed Suites
1. `node private/audit_site.js` — 182 unique HTML `data-i18n` keys audited across `ar`, `en`, `tl`, `id` (0 missing keys) + 62 event handlers + 4-language runtime evaluation cleanly passed.
2. `node private/smoke.js` — Archive extraction (`JSZip`/`PapaParse`), forensic analysis, and runtime DOM checks passed.
3. `node private/test_minified.js` — Production obfuscated `core.min.js` scenario routing & DOM verification passed.
4. `node private/test_phase1b_restructure.js` — 10/10 restructure checks passed (duplicate IDs, step gating, pre-analysis empty state, 9-section Analysis Hub with unmasked emails, Provenance modal, multi-case isolation, CRUD, IndexedDB restore, zero Arabic leak in English mode).
5. `node private/test_master_plan_v13.js` — 5/5 relational API & Operator unmasked email checks passed against `0001_rsi_v13_relational_schema.sql`.
6. `node private/test_stage1_audit.js` — 3/3 Stage 1 security & UI/SEO checks passed (`worker.js` `P0-01`/`P0-02`/`P0-04`, `worker_api_v13.js` RS256 JWT + spoofed header rejection + `OWNER_EMAIL_HASH` `SUPER_ADMIN` + `BANNED 403`, `@New Case` elimination, 6-objective CSS tokens, `status.json`, `favicon.svg`, version `1.3.0`).
7. `node private/test_stage2_stage3_full.js` — Canonical RSI AI rules + `analyze_inbound_email` HITL gate + `0001` & `0002` D1 schema + `SUPER_ADMIN` Ban/Unban + `gmail.readonly` OAuth scope restriction + 6-rule Gmail Monitor deduplication/review queue + encrypted per-user Telegram settings passed.

## Scope & External Dependency Limitations
- Cloudflare Access & Google OAuth verification in `test_stage1_audit.js` / `test_stage2_stage3_full.js` used local RSA-2048 keys (`CF_ACCESS_JWKS_JSON` / `GOOGLE_JWKS_JSON`), `node:sqlite` in-memory D1 adapter, and `RSI_DISABLE_OUTBOUND_TELEGRAM="true"`.
- Live production Worker (`alberopbr.goky40.workers.dev`) and live D1 migrations require configuring secrets (`RSI_ADMIN_KEY`, `RSI_SESSION_SECRET`, `OWNER_EMAIL_HASH`, `OWNER_HASH_SALT`, `TOKEN_ENCRYPTION_KEY`, `GOOGLE_OAUTH_CLIENT_ID`, `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`) and running `wrangler d1 migrations apply` + `wrangler deploy`.
