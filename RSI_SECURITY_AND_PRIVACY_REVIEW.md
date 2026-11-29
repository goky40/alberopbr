# RSI Security and Privacy Review

**Review Date:** `2026-11-29`  
**Scope:** Local browser workspace, cookies, IndexedDB `RSI_DB_v1`, ZIP/CSV ingestion, CSV exports, JSON transfer, AI Context (`RSI-AI-CONTEXT-1.1`), CSS/JS bundles, and Cloudflare Worker `alberopbr`.

---

## 1. Verified Security & Privacy Controls

1. **Local-First Exports:** Raw `access-results.zip` and CSV archives are processed strictly inside browser memory via `JSZip`/`PapaParse`/`pako` (`processFilesList`). Zero raw exports are sent to Cloudflare or external servers.
2. **Zero PII in Cookies:** Removed legacy username cookies from `core.js`. Only the opaque UUID `rsi_workspace_id` cookie (plus non-PII UI language code) is stored. Note: static GitHub Pages client JavaScript cannot set `HttpOnly`; therefore keeping cookies free of PII mitigates exposure.
3. **Strict Secret Stripping:** `RsiPrivacyManager` + `FORBIDDEN` column sets strip passwords, OTPs, backup codes, `.ROBLOSECURITY` cookies, tokens, private keys, and full card numbers before AI handoff or export.
4. **Explicit AI Pre-Send Notice:** `#aiPreSendNotice` renders inside `#p-aichat` before user transmission, stating the active `@username`, objective key, `RSI-AI-CONTEXT-1.1` scope, and exclusions. No background/silent case chat handoff occurs on page open or case selection.
5. **Decompression & Path Traversal Hardening:** `processFilesList` blocks `../` path traversal (`isSafeZipPath`), limits archive size (`64 MB` per file), caps cumulative uncompressed text (`128 MB`), and caps entry count (`250` files).
6. **CSV Formula Injection Neutralization:** `window.__rsiCsvEscapeCell` (used by `uiExportSafeCsv`) prefixes cells beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'`.
7. **Tamper-Evident JSON Transfer:** `RsiLocalStorage.exportCaseJson` strips `workspace_id` and appends `export_meta.integrity_fnv1a`; `importCaseJson` rejects corrupted/modified payloads (noted explicitly as integrity detection, not cryptographic authenticity).
8. **XSS Defense:** All dynamic user/archive strings rendered via `rsi_workspace_ui.js` pass through `esc(...)` entity escaping, and no secrets exist in `core.min.js`, `assets/css/rsi.min.css`, or `styles/*.css`.
