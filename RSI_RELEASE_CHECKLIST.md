# RSI Release Checklist (v1.3.0 Staging Ready Candidate)

- [x] **Branch Guard & Rollback:** Executed strictly on `feat/rsi-case-dashboard-ui` (rollback tag `baseline-v1.1-start`). NOT merged into `main`.
- [x] **Pinned Toolchain:** `package.json` & `package-lock.json` pin `javascript-obfuscator@5.11.0` & `jsdom@28.1.0` (removed floating `npx --yes` from `integrate_full.js`).
- [x] **Modular CSS Production Bundle:** `styles/*.css` (11 files) built via `npm run build:css` -> `assets/css/rsi.min.css` (`13,798` bytes, `sha256:32f42af2aae4`).
- [x] **Full Unmasked Emails Enforced:** Zero `***` masking across Email Register, Billing Forensics, AI Pre-Send Preview, D1 schema, and Operator Dashboard.
- [x] **Staging D1 & Migrations:** Provisioned `alberopbr-rsi-staging` (`46baee53-941a-4be0-ac35-c313dc3d5483`), applied `migrations/0001_rsi_v13_relational_schema.sql` (`17` tables verified).
- [x] **Final JavaScript Obfuscation:** Generated `core.min.js` (`828,917` bytes) via pinned `javascript-obfuscator@5.11.0`, linked from `index.html` (`86,129` bytes).
- [x] **All 9 Test Suites Passing Post-Final-Edit:** `audit_site.js`, `smoke.js`, `test_scenario_router.js`, `test_minified.js`, `test_full_spec.js`, `test_tos_guardrails.js`, `test_phase1b_restructure.js` (`10/10`), `test_master_plan_v11.js` (`5/5`), `test_master_plan_v13.js` (`5/5`) + `impeccable detect index.html` (`EXIT=0`).
- [ ] **Production Promotion Prerequisites (Owner Action Before Merging/Deploying Production):**
  1. Provision Worker production secrets (`RSI_SESSION_SECRET`, `RSI_ADMIN_KEY`) and configure desired OIDC / Cloudflare Access identity provider on production Worker `alberopbr`.
  2. Provision production D1 database (`alberopbr-rsi-prod`), apply `migrations/0001_rsi_v13_relational_schema.sql`, and add its binding (`RSI_DB`) to `wrangler.jsonc`.
  3. Approve merging `feat/rsi-case-dashboard-ui` into `main` for GitHub Pages release.
