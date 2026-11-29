# RSI Authentication and Database Discovery (v1.3.0 Phase 0)

**Discovery Timestamp:** `2026-11-29T04:48:20+02:00`  
**Account:** `Goky40@gmail.com's Account` (`c170d43b7bc592f6703d529a0c2ec902`)  
**Tooling:** `wrangler 4.169.0`, `Node.js v24.22.1`, `npm 12.2.2`, `javascript-obfuscator 5.11.0`

---

## 1. Existing Cloudflare & Auth Inventory

| Resource / Secret | Live Inspection Output | Implication for v1.3.0 |
|---|---|---|
| Cloudflare Worker `alberopbr` | Deployed active version `f378fd55-7cbb-45b2-850a-0aa2e263aaa7` (`2026-11-29T02:03:39.471Z`) | Live AI gateway (`GEMINI_API_KEY` + `@cf/meta/llama-3.3-70b-instruct-fp8-fast`), `netinfo`, `track_account` KV telemetry. |
| KV Namespace `ALBER_CACHE` | `id: 77c4d88e3ebf42909a38ebfd1180722c` | Preserved for AI caching and legacy telemetry; **not** used as the authoritative relational case database. |
| Cloudflare D1 Databases | `npx wrangler d1 list` returned `0` databases before Stage 1 | Created separate staging database `alberopbr-rsi-staging` first; production D1 `RSI_DB` not activated until staging migration/auth verification & user review. |
| Secrets (`wrangler secret list`) | `GEMINI_API_KEY` (`secret_text`) only | No OAuth/OIDC client secret (`GOOGLE_CLIENT_SECRET`), Cloudflare Access AUD/Team domain, or signing secret (`RSI_SESSION_SECRET`, `RSI_ADMIN_KEY`) configured yet on live production. |
| Legacy `ADMIN_KEY` fallback in `worker.js` | Line 110 has fallback literal `"alber_admin_secret_2026"` for legacy `?action=admin_telemetry` | New v1.3.0 `/api/admin/*` endpoints **must not** accept any hardcoded fallback; they require a real server-configured secret / Cloudflare Access JWT & fail closed (`401`/`503`) when unconfigured. |

---

## 2. Authentication & Database Decisions (`ADR-0004`)

- **Database:** Cloudflare **D1** (`RSI_DB` binding) with versioned SQL migrations (`migrations/`). Separate **staging D1 database (`alberopbr-rsi-staging`)** provisioned and tested first; production Worker `alberopbr` remains unchanged until production secrets & D1 promotion are explicitly approved by the owner.
- **Identity Provider / Customer Auth Architecture:**
  - Verified server-side session tokens signed with HMAC-SHA256 (`RSI_SESSION_SECRET`) issued from a verified identity assertion (Cloudflare Access / Google ID Token / OIDC `sub` verification or server-verified Local Auth Adapter in staging/test mode — **never** trusting frontend-supplied `user_id`, `role`, or `is_admin` headers/body fields and **never** storing Roblox passwords/tokens).
  - Because live `wrangler secret list` does not yet hold external OAuth/Cloudflare Access credentials (`GOOGLE_CLIENT_ID` / `CF_ACCESS_AUD` / `RSI_SESSION_SECRET` / `RSI_ADMIN_KEY`), production cloud customer persistence stays cleanly gated behind server secret configuration, while the complete D1 schema, Worker API isolation, customer/operator dashboards, and staging/local auth adapter tests execute end-to-end.
