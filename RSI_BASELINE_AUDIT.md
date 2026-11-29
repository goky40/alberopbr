# RSI Baseline Audit (Stage 0)

**Audit Timestamp:** `2026-11-29T04:37:00+02:00`  
**Repository:** `goky40/alberopbr`  
**Branch:** `feat/rsi-case-dashboard-ui`  
**Rollback Baseline Tag:** `baseline-v1.1-start` (`007f8ec`, parent `45e16e2`)  
**Specification Reference:** `RSI_MASTER_PROJECT_PLAN_v1.1.md` & `Roblox_Support_Intelligence_v0.4.0.md` (Parts I & II read-only)

---

## 1. Local Workspace vs Public Repository Reality Check

| Artifact / Layer | Public Git State | Local Workspace (`private/` gitignored) | Audit Verdict |
|---|---|---|---|
| `index.html` | Tracked (`85,029` bytes) | Synced from `private/ai/home/index.html` | Contains SaaS UI shell, inline `<style>` rules (`136` lines), Tailwind CDN `<script src="https://cdn.tailwindcss.com">`, `pako`/`jszip`/`papaparse`, inline AI chat script, and `<script src="core.min.js?v=4.0.0">`. **No `styles/*.css` or `assets/css/rsi.min.css` yet before v1.1 Stage 2.** |
| `core.min.js` | Tracked (`768,073` bytes) | Generated from `private/ai/home/core.js` via `javascript-obfuscator` | **Verified reproducible obfuscated bundle.** References modular engines + `rsi_workspace_ui.js`. |
| `private/ai/home/*.js` | Gitignored (`private/`) | Present locally: `11` RSI/UI modules + monolithic `core.js` (`557,594` bytes) | Verified present and executable in Node JSDOM suites (`audit_site.js`, `smoke.js`, `test_full_spec.js`, `test_minified.js`, `test_phase1b_restructure.js`). |
| `worker.js` | Tracked (`671` lines) | Identical | Active Cloudflare Worker (`alberopbr`). Deployed version `f378fd55-7cbb-45b2-850a-0aa2e263aaa7` verified live via Wrangler & HTTP `GET /?action=netinfo`. |
| `wrangler.jsonc` | Tracked | Identical | Declares `AI` binding, KV `ALBER_CACHE` (`77c4d88e3ebf42909a38ebfd1180722c`), compatibility date `2026-11-19`. |
| `private/ai/CATA-Auto-v5.9 exctaion/` | Gitignored (`private/`) | Present (`content.js`, `gmail_content.js`, `manifest.json`, `popup.html`, `popup.js`, `xx.py`) | Local browser extension source for CATA template reference (Phase 6 integration check). |

---

## 2. Discrepancies Identified Against `RSI_MASTER_PROJECT_PLAN_v1.1.md`

1. **Missing Modular CSS Architecture & `assets/css/rsi.min.css`:**
   - Currently `index.html` mixes Tailwind CDN + inline `<style>` rules + Tailwind utility classes generated inside `rsi_workspace_ui.js`. No modular `styles/*.css` layer or minified production CSS bundle exists yet.
2. **Domain Engine Contract Envelope Gap:**
   - Existing engines (`RsiEmailRoleEngine`, `RsiBillingEngine`, `RsiForensicsEngine`, `RsiAgeHashingEngine`, `RsiRecoveryPortalEngine`) return domain objects cleanly, but do not yet attach the unified `RSI_DATA_MODEL_AND_MODULE_CONTRACTS_v1.0.md` Section 1 envelope (`engine_id`, `engine_version`, `run_id`, `case_id`, `status`, `findings[]`, `evidence_refs[]`, `warnings[]`, `limitations[]`, `errors[]`, `generated_at`).
3. **ZIP/CSV Resource Limits & CSV Export Formula Safety:**
   - `processFilesList` in `core.js` validates `isSafeZipPath`, but lacks explicit `MAX_COMPRESSED_BYTES`, `MAX_UNCOMPRESSED_BYTES`, and `MAX_ZIP_ENTRIES` decompression guards, and explicit raw-vs-normalized timestamp pairing.
4. **AI Handoff Notice & Inline Chat Script Location:**
   - `index.html` contains an inline `<script>` (`lines 916–1122`) implementing `sendAiChatMessage` and `syncCloudAccountIntel`. It does not yet display a dedicated pre-send notice/summary preview of what sanitized fields leave the browser, nor is that JS compiled into obfuscated `core.min.js`.
5. **Email Presentation Masking Toggle:**
   - Legacy `smoke.js` and `worker.js` mandate unmasked emails in diagnostic tables and AI output, whereas `RSI v1.1 Section 7.6` recommends masked dashboard defaults with a deliberate Reveal control and unmasked internal storage. Reconciled cleanly via per-record Reveal toggle on the SaaS dashboard without breaking legacy compatibility (`ADR-0001`).
6. **Self-Diagnostics, Learning Log & Schema Migration Registry:**
   - `RsiLocalStorage` has `RSI_DB_v1` IndexedDB + `restoreCase`, but needs formal migration helpers (`migrateCaseRecord`), legacy backup preservation, quota/private-browsing error classification, optional SHA-256 export integrity digest, user-confirmed outcome log, and runtime self-diagnostics UI.
