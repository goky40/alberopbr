# Changelog — Alber OPBR × RSI

## [v1.3.0 Candidate on `feat/rsi-case-dashboard-ui`] — 2026-11-29

### Added & Updated per `RSI Master Project Plan v1.3.0`
- **Cloudflare Staging D1 & Migrations:** Provisioned `alberopbr-rsi-staging` (`46baee53-941a-4be0-ac35-c313dc3d5483`) and added `migrations/0001_rsi_v13_relational_schema.sql` (14 relational tables covering customer profiles, independent visits, normalized Roblox account recurrence index, unmasked `case_emails`, `billing_records`, evidence, timeline, analysis runs, portal attempts, tickets, AI conversations, and `admin_audit_log`) + `wrangler.staging.jsonc`.
- **Authenticated Server API Boundary (`worker_api_v13.js`):** Added `/api/auth/session`, `/api/me`, `/api/me/notice`, `/api/cases`, `/api/cases/:caseId`, `/api/cases/:caseId/parsed-records`, `/api/admin/account-index`, `/api/admin/cases/:caseId`, and `/api/admin/audit-log` preserving all existing `worker.js` routes untouched.
- **Full Unmasked Email Visibility:** Removed star-masking (`***`) across RSI UI & central database records; full email and payer-email addresses render visibly to the case-owning customer and authorized operator dashboard.
- **Schema `RSI-CASE-2.2` & Ownership Assessment Separation:** Added 8 canonical claimant relationships alongside separate evidence-based `ownership_assessment` (`NOT_ASSESSED`, `USER_REPORTED`, `EVIDENCE_SUPPORTS_CLAIM`, `CONFLICTING_EVIDENCE`, `INSUFFICIENT_EVIDENCE`), explicit `RSI-DATA-NOTICE-1.0` consent & `365`-day retention notice, and Restricted Operator Recurrence & Case Intelligence Dashboard (`#rsiOperatorModal`).
- **Pinned Reproducible Toolchain:** Added `package.json` & `package-lock.json` pinning `javascript-obfuscator@5.11.0`.

## [v1.1.0 Foundation] — 2026-11-29
- Modular CSS architecture (`styles/*.css` → `assets/css/rsi.min.css`), 3-step Gateway, multi-case workspace isolation, 6 Objective Dashboards, 9-section RSI Analysis Hub, ZIP/CSV hardening, structured engine envelopes, CATA appeals, Self-Diagnostics, and AI Pre-Send Privacy Notice.
