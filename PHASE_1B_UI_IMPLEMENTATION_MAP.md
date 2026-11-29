# Phase 1B & v1.3.0 UI Implementation Map

**Repository:** `goky40/alberopbr`  
**Branch:** `feat/rsi-case-dashboard-ui`

---

## 1. Navigation & Modal Topology (`index.html` + `styles/*.css` + `rsi_workspace_ui.js`)

```
index.html (86,129 bytes | links assets/css/rsi.min.css?v=1.1.0 & core.min.js?v=4.0.0)
├── Header + Language Selector (#portalLangSelect: ar / en / tl / id) + Mobile Case Drawer Trigger
├── #rsiSidebar (Workspace Controls + #rsiAuthSyncSlot Customer Profile/Cloud Save + Multi-Case Switcher)
├── #rsiContextBar (Persistent Orientation Bar: Workspace, @username, Stage, Completed, Remaining, Gateway link)
├── #rsiGatewayView (Strict 3-Step Gateway: Q1 Data File -> Q2 Objective 1-6 -> Step 3 Identity & 8 Claimant Relationships)
├── #rsiDashboardView (6 Objective-Specific Dashboards + 9-Section Analysis Hub + Self-Diagnostics + Learning Outcomes)
├── #p-aichat (Case-Isolated AI Support Panel + Explicit #aiPreSendNotice displaying exact emails before Send)
├── #rsiProvenanceModal (Source File, Record Ref, UTC Timestamp & Conflict Inspector)
└── #rsiOperatorModal (Restricted Operator Dashboard: Recurrence Counts, Distinct Customers, Full Unmasked Emails & Payer Emails)
```

---

## 2. Backend, Database & Build Files

| Artifact | Purpose |
|---|---|
| `migrations/0001_rsi_v13_relational_schema.sql` | 14 relational D1 tables (`rsi_users`, `roblox_accounts`, `rsi_cases`, unmasked `case_emails`, unmasked `billing_records`, `case_evidence`, `case_events`, `analysis_runs`, `portal_attempts`, `support_tickets`, `ai_conversations`, `customer_activity`, `admin_audit_log`) |
| `wrangler.staging.jsonc` | Isolated staging Worker config bound to `alberopbr-rsi-staging` (`46baee53-941a-4be0-ac35-c313dc3d5483`) |
| `worker_api_v13.js` | Server-verified HMAC-SHA256 customer auth (`/api/auth/session`), ownership-scoped `/api/me`, `/api/cases*`, and fail-closed `/api/admin/*` routes |
| `worker.js` | Preserved live AI / KV / `netinfo` / `track_account` Worker with `/api/` dispatch hook |
| `styles/*.css` → `assets/css/rsi.min.css` | 11 CSS modules built into `13,798`-byte production stylesheet |
| `package.json` & `package-lock.json` | Pins `javascript-obfuscator@5.11.0` & `jsdom@28.1.0` with `build:production` & test scripts |
