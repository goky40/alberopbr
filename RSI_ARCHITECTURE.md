# RSI Architecture & Decisions (ADR Log)

**Product:** Alber OPBR × Roblox Support Intelligence (RSI)  
**Branch:** `feat/rsi-case-dashboard-ui`

---

## 1. Layered Architecture

- **Structure (`index.html`):** Semantic workspace layout (`#rsiSidebar`, `#rsiContextBar`, `#rsiGatewayView`, `#rsiDashboardView`, `#p-aichat`, `#rsiProvenanceModal`).
- **Presentation (`styles/*.css` → `assets/css/rsi.min.css?v=1.1.0`):** Design tokens (`--rsi-*`), logical RTL/LTR rules, breakpoints (`<=639px`, `640–1023px`, `>=1024px`, `>=1440px`), `:focus-visible`, `prefers-reduced-motion`, and `.rsi-*` components cleanly separated from HTML & JS.
- **Orchestration & Engines (`private/ai/home/rsi_*.js` + `core.js` → obfuscated `core.min.js?v=4.0.0`):** Pure client-side ZIP/CSV ingestion, IndexedDB `RSI_DB_v1`, domain engines returning structured contract envelopes, and strict isolated case state switching.
- **External AI Gateway (`worker.js`):** Existing Cloudflare Worker (`alberopbr`, active version `f378fd55-7cbb-45b2-850a-0aa2e263aaa7`) preserved untouched.

---

## 2. Architecture Decision Records

### ADR-0001 — Email Presentation Default vs Legacy Compatibility
- **Decision:** Keep full email records intact in IndexedDB `RSI_DB_v1`; render **masked addresses (`a_***@test.com`) with an explicit `Reveal / Hide` toggle (`uiToggleEmailReveal`)** inside the new SaaS **8.2 Email Role Register** (`rsi_workspace_ui.js`), while preserving unmasked diagnostics in the hidden legacy table (`#elEmailsBody` verified by `smoke.js`) and in explicit Worker AI responses (`worker.js` `ZERO_EMAIL_MASKING`).
- **Rationale:** Satisfies `RSI_MASTER_PROJECT_PLAN_v1.1.md` §7.6 without breaking legacy automated checks or support-copy workflows.

### ADR-0002 — Dual Build Pipeline (Unobfuscated CSS + Obfuscated JS)
- **Decision:** Keep CSS source (`styles/*.css`) public and minified into `assets/css/rsi.min.css` (`private/build_css.js`), completely independent from JavaScript obfuscation (`javascript-obfuscator` → `core.min.js`). Retain legacy Tailwind CDN alongside `.rsi-*` rules during incremental migration until full utility parity audit.
- **Rationale:** Complies with `RSI_UI_DESIGN_SYSTEM_AND_CSS_ARCHITECTURE_v1.0.md` §10–11 while preventing layout regressions on legacy hidden tables/chat controls.

### ADR-0003 — Upstream Gateway Change Stale Flagging
- **Decision:** Changing Question 1 (`data_file_status`) or Question 2 (`user_objective`) after an analysis has run flags `stale_analysis = true` and `lifecycle_status = 'ACTION_REQUIRED'` without silently deleting previously entered emails or extracted records.
- **Rationale:** Enforces navigation invariants in `RSI_MASTER_PROJECT_PLAN_v1.1.md` §5.3.
