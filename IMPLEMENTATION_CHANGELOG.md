# IMPLEMENTATION CHANGELOG

## Modified & Added Files

### Workers & Database Migrations
- `worker.js` — Closed unauthenticated `account_intel` (`GET`) and public `intel` exposure in `POST track_account` and chat responses; eliminated hardcoded `"alber_admin_secret_2026"`; rejected query-string `?key=`; removed telemetry `snippet`; replaced `RSI_V040_SYSTEM_CORE` with canonical `RSI_CANONICAL_RULES_V130`; added `analyze_inbound_email` HITL route; unified `status.json` check (`active === false || maintenance === true || ai_enabled === false`).
- `worker_api_v13.js` — Added `verifyRs256Jwt` for Cloudflare Access JWT & Google OIDC; rejected unverified `Cf-Access-Authenticated-User-Email` headers; implemented salted `SHA-256` `OWNER_EMAIL_HASH` elevation to `SUPER_ADMIN`; added `is_banned` / `BANNED` `403` enforcement; implemented AES-GCM `encryptSecret`/`decryptSecret`; added `/api/admin/ban-customer`, `/api/admin/unban-customer`, `/api/oauth/gmail/*` (strictly `gmail.readonly`, 6-rule matching & dedup, HITL reply gate), and `/api/me/telegram`.
- `migrations/0002_rsi_v14_google_gmail_telegram.sql` — Extended `rsi_users` with Google/Role/Ban columns and added `customer_oauth_connections`, `case_tickets`, `gmail_monitored_messages`, and `customer_telegram_settings`.

### Frontend Sources & Design System
- `private/ai/home/rsi_workspace_ui.js` — Fixed `@New Case` placeholder separation (`case_name` vs `account.username` + missing username prompt), accurate gateway step display, 6 objective badges, Gmail Monitor & Telegram status panel, Operator Ban button, and `refreshAiChatGateUI()` sync on render.
- `private/ai/home/rsi_cloud_chat_bridge.js` — Extracted inline runtime cloud sync, AI gate, and chat logic from HTML into modular source file.
- `private/ai/home/index.html` & `index.html` — Removed inline `<style>` and application `<script>`; removed `<meta name="keywords">`; added `favicon.svg`; unified `v1.3.0` metadata and `#appVersionBadge`; raised `h1` size step for typography hierarchy.
- `private/ai/home/core.js` — Updated `I18N.pageTitle` to `v1.3.0`; updated `renderVisitorNetworkBadge()` to separate `IP`, `Country Code`, `Country Name`, `ISP`, and `ASN`.
- `private/integrate_full.js` — Added `rsi_cloud_chat_bridge.js` to bundle and enforced version consistency check across `package.json`, `status.json`, and `index.html`.
- `styles/tokens.css`, `styles/base.css`, `styles/gateway.css`, `styles/workspace.css`, `assets/css/rsi.min.css` — Added `--rsi-obj-1` through `--rsi-obj-6`, semantic badges, and consolidated inline CSS rules into `styles/base.css`.
- `status.json`, `favicon.svg`, `core.min.js` — Updated shared status contract, favicon asset, and obfuscated bundle.

## Legacy Compatibility Bridge Inventory (`rsiLegacyCompatBridge`)
- Preserved `#rsiLegacyCompatBridge` (`hidden`) because `core.js`, `rsi_workspace_ui.js`, and test suites actively bind `#zipInput`, `#fRole`, `#fIssue`, `#fWindow`, `#userMacInput`, `#codecArea`, `#ticketDraftArea`, `#ticketStage2Area`, `#p-aichat`, and status outputs.

## Unmodified Production Resources
- `googlefbcf61c5bfb2413b.html` — Unchanged (`google-site-verification: googlefbcf61c5bfb2413b.html`).
- `robots.txt` & `sitemap.xml` — Preserved canonical URL `https://goky40.github.io/alberopbr/`.
- Production Cloudflare Worker secrets, KV namespace, and live D1 deployment — Not modified directly.
