# RSI Source and Build Map (Stage 0)

## 1. Authoritative Source Locations

| Layer | Canonical Source Path | Generated Public Output | Git Tracking |
|---|---|---|---|
| **HTML Structure** | `private/ai/home/index.html` | `index.html` (root) | Source in `private/` (ignored); `index.html` tracked |
| **Modular CSS (New v1.1 Layer)** | `styles/tokens.css`, `reset.css`, `base.css`, `layout.css`, `components.css`, `gateway.css`, `workspace.css`, `dashboard.css`, `rtl.css`, `responsive.css`, `accessibility.css` | `assets/css/rsi.min.css` | Both `styles/` and `assets/css/rsi.min.css` tracked publicly (no secrets in CSS) |
| **CSS Build Script** | `private/build_css.js` | `assets/css/rsi.min.css` | Build script in `private/` |
| **Readable JS Modules (Source of Truth)** | `private/ai/home/rsi_*.js` (`10` domain/storage modules + `rsi_workspace_ui.js`) + `private/ai/home/core.js` | `private/ai/home/core.js` (integrated bundle) | In `private/` |
| **JS Integration & Obfuscation Pipeline** | `private/integrate_full.js` | `core.min.js` via `npx --yes javascript-obfuscator ... --compact true --string-array true --string-array-encoding base64` | `core.min.js` tracked publicly |
| **Cloudflare Worker** | `worker.js` + `wrangler.jsonc` | Worker `alberopbr` (`alberopbr.goky40.workers.dev`) | Tracked publicly; deployed independently via `wrangler` |
| **Test Suites** | `private/audit_site.js`, `smoke.js`, `test_scenario_router.js`, `test_minified.js`, `test_full_spec.js`, `test_tos_guardrails.js`, `test_phase1b_restructure.js` (+ new CSS/v1.1 suite) | Executed in Node.js + JSDOM | In `private/` |

---

## 2. Two Separate Production Build Pipelines

1. **CSS Pipeline (Non-Obfuscated, Reproducible Minification):**
   `styles/*.css` → `node private/build_css.js` (syntax & brace balance validation + deterministic concatenation + comment/whitespace minification) → `assets/css/rsi.min.css` (linked from `index.html` with cache-buster `?v=1.1.0`, zero source maps).

2. **JavaScript Pipeline (Obfuscated Production Bundle):**
   `private/ai/home/rsi_*.js` + `core.js` → `node private/integrate_full.js` (module injection + HTML sync) → `npx --yes javascript-obfuscator private/ai/home/core.js --output core.min.js --compact true --string-array true --string-array-encoding base64` → `core.min.js` (linked from `index.html?v=4.0.0`) → post-obfuscation JSDOM suites (`test_minified.js`, `test_phase1b_restructure.js`, full v1.1 suite).
