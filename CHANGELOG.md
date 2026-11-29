# Changelog — Alber OPBR × RSI

## [v1.1.0 Restructure Candidate on `feat/rsi-case-dashboard-ui`] — 2026-11-29

### Added
- **Modular CSS Design System (`styles/*.css` → `assets/css/rsi.min.css`):** 11 stylesheet modules covering tokens, reset, base typography, layout, components, Gateway cards, multi-case sidebar, analysis dashboard, RTL/LTR logical rules, responsive breakpoints, and accessibility (`prefers-reduced-motion`, `:focus-visible`).
- **3-Step Single Gateway & Orientation Bar:** Progressive intake (`Q1` file availability → `Q2` objective `1–6` → Step 3 identity + claimant role) with stale-analysis invalidation if upstream answers change.
- **Multi-Case Isolated Workspace:** Sidebar case switcher (`+ New`, `Rename`, `Duplicate`, `Archive`/`Restore`, `Delete`, search/filter, tamper-evident JSON export/import), per-case IndexedDB isolation (`analysis_snapshot`, `emails`, `billing`, `forensics`, `age_history`, `portal_attempts`, `tickets`, `ai_chat_history`).
- **Tailored Dashboards & 9-Section Analysis Hub:** Dedicated objective tabs, masked-by-default Email Register with deliberate Reveal button (`ADR-0001`), Source Provenance modal, non-destructive user corrections (`USER_CORRECTED`), Timeline filter, CATA Moderation Appeal drafts, safe CSV export, Self-Diagnostics, User-Confirmed Learning log, and pre-send AI Privacy Notice.
- **Security Hardening:** ZIP decompression limits (`64 MB`/`128 MB`/`250` entries), path-traversal guard, and CSV formula injection escaping (`__rsiCsvEscapeCell`).

### Preserved
- Existing RSI parsing engines (`JSZip`/`PapaParse`/`pako`), ToS pre-purchase guardrails, TEMP Stage 1 `<= 650`-char limit, Cloudflare Worker `alberopbr` (`worker.js`), and `javascript-obfuscator` build pipeline for `core.min.js`.
