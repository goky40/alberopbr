# RSI Test Strategy

| Layer | Script | Target | Cadence |
|---|---|---|---|
| **Static I18N & Runtime Sanity** | `node private/audit_site.js` | `index.html` + `private/ai/home/core.js` | Every build |
| **Parser & Unmasked Legacy Smoke** | `node private/smoke.js` | `index.html` + `private/ai/home/core.js` | Every build |
| **Scenario Router & Codec Bound** | `node private/test_scenario_router.js` | `index.html` + `private/ai/home/core.js` | Every build |
| **Obfuscated Production Smoke** | `node private/test_minified.js` | `index.html` + **`core.min.js`** | Every build |
| **Spec Tests A–Z** | `node private/test_full_spec.js` | Modular `rsi_*.js` engines + Mock IndexedDB | Every build |
| **ToS & Pre-Purchase Guardrails** | `node private/test_tos_guardrails.js` | `worker.js` + `core.js` guardrails | Every build |
| **Phase 1B SaaS E2E Restructure** | `node private/test_phase1b_restructure.js` | **`index.html` + `core.min.js`** + Mock IndexedDB (10 checks: Gateway, Isolation, CRUD, Objectives 1–6, Masked Emails, Provenance, TEMP `<=650`, 4-lang RTL/LTR) | Every build |
| **Master Plan v1.1 Acceptance** | `node private/test_master_plan_v11.js` | **`index.html` + `core.min.js` + `assets/css/rsi.min.css`** (5 checks: CSS tokens/build, schema migrations, tamper-evident export, structured engine envelopes, CATA ToS, ZIP/CSV defense, Self-Diagnostics, AI notice, User learning) | Every build |
| **UI Lint / Anti-Pattern Scan** | `npx impeccable detect index.html` | `index.html` | Release candidate |
