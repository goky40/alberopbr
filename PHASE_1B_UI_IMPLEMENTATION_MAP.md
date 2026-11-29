# Phase 1B UI Implementation Map

**Repository:** `goky40/alberopbr`  
**Branch:** `feat/rsi-case-dashboard-ui`  
**Architecture Flow:** `SINGLE GATEWAY → WORKSPACE → CASE SWITCHER → OBJECTIVE-SPECIFIC CASE DASHBOARD → RSI ANALYSIS DASHBOARD`  
**Reference Specification Read:** `Roblox_Support_Intelligence_v0.4.0.md` (Part I & Part II read-only; Part III+ untouched)

---

## 1. Navigation & View Architecture

```
index.html (SaaS Shell)
├── Header + Global Language Selector (#portalLangSelect: ar / en / tl / id) + Mobile Case Drawer Button
├── #rsiSidebar (Compact Workspace & Multi-Case Switcher)
│   ├── Workspace ID indicator (#rsiSidebarWorkspaceId — opaque cookie rsi_workspace_id)
│   ├── Actions: + New Case (uiCreateNewCase), Import JSON (uiImportCaseJson)
│   ├── Search & Filters: #rsiCaseSearchInput, #rsiCaseFilterObj, #rsiCaseFilterStatus
│   ├── Case List (#rsiSidebarCaseList) with Switch, Rename, Duplicate, Archive/Restore, Export JSON, Delete
│   └── Local Privacy Controls: Delete Cookies, Delete All Local Data
└── Main Panel
    ├── #rsiContextBar (7-point Orientation Bar: Workspace, Active Username, Stage, Objective, Completed, Remaining, Next Action)
    ├── #rsiGatewayView (3-Step Strict Progressive Single Gateway)
    │   ├── Step 1: Data File Availability Q1 (YES_AVAILABLE / NO_NOT_AVAILABLE / WAITING_FOR_FILE / NOT_SURE_WHAT_FILE_IS)
    │   ├── Step 2: Objective Selection Q2 (Objectives 1–6; gated behind Q1)
    │   └── Step 3: Account Identity (@username), Distinct Display Name & Claimant Role + Optional Archive Upload
    ├── #rsiDashboardView (Objective-Specific Dashboard + Dedicated 9-Section RSI Analysis Dashboard)
    ├── #p-aichat (Isolated AI Support Panel — hidden outside active Case Dashboard ai_chat tab)
    └── #rsiProvenanceModal (Source File, Record Ref, UTC Timestamp, Classification & Conflict Inspector)
```

---

## 2. Objective-Specific Dashboards Mapped (Section 7)

Implemented in `private/ai/home/rsi_workspace_ui.js` (`getTabsForObjective` & `renderDashboardTabBody`):

| ID | Objective Enum | Tailored Primary Tabs | Specific Guardrails |
|---|---|---|---|
| `1` | `SUPPORT_GUIDANCE` | Overview, Recovery Issues & Portal, Ticket & Reply Register, Billing & First Payment, Security & 2SV History, Evidence Timeline, RSI Analysis Hub, AI Assistant | Stage 1 TEMP `<= 650` chars, strict role distinction |
| `2` | `PRE_PURCHASE_SECURITY_SCREENING` | Overview, Export Completeness, Email History & Roles, First-Payment Audit, Seller Disclosures & Conflicts, Security & Age Checks, RSI Analysis Hub, AI Assistant | Seller disclosures vs export conflicts; Support ticket drafting blocked (ToS) |
| `3` | `OWNER_SECURITY_ASSESSMENT` | Overview, Security & 2SV History, Email Changes & Roles, Devices/Sessions & IP, Timeline & Unusual Events, RSI Analysis Hub, AI Assistant | Owner-scoped audit; no buyer claims |
| `4` | `CURRENT_HOLDER_ACCOUNT_ISSUE` | Overview, Issue & Holder Role, Emails & Stabilization, Security & Portal Controls, Evidence & Conflict Ledger, RSI Analysis Hub, AI Assistant | Holder-scoped troubleshooting without Creator impersonation |
| `5` | `ACQUIRED_ACCOUNT_ACCESS_LOST` | Overview, Holder vs Creator Track Separation, Email Register, First vs Later Billing, Portal & Safe Options, RSI Analysis Hub, AI Assistant | Strict separation of acquirer proof vs creator/genesis records |
| `6` | `GENERAL_REVIEW` | Overview, Flexible RSI Capability Picker, RSI Analysis Hub, AI Assistant | Displays only user-selected RSI capabilities |

---

## 3. Reused Core Modules & Files Modified

### Core RSI Modules (Preserved & Reused in `private/ai/home/`)
1. `rsi_local_storage.js` — IndexedDB (`RSI_DB_v1`), opaque `rsi_workspace_id` cookie, Case CRUD + added `restoreCase(caseId)`.
2. `rsi_privacy_manager.js` — Zero PII cookie policy, secret/credential redaction on AI exports.
3. `rsi_case_context.js` — `RSI-CASE-2.1` schema (`setRawExtracted`, `setUserCorrection`, `validateCase`), extended with isolated per-case state fields (`portal_attempts`, `tickets`, `billing`, `forensics`, `age_history`, `analysis_snapshot`, `ai_chat_history`, `gateway_step`).
4. `rsi_user_journey.js` — Strict Gateway progression rules & prerequisite validators.
5. `rsi_email_role_engine.js` — Multi-role email classification (keeps roles strictly separated; defaults ambiguous roles to `UNKNOWN`).
6. `rsi_forensics_engine.js` — `analyzeIpRecords`, `analyzeMacRecords` (`MAC_NOT_PRESENT_IN_SUPPLIED_EXPORT` when absent), `analyzeDevicePlatforms`.
7. `rsi_age_hashing_engine.js` — `analyzeAgeTransitions` (`NOT_FOUND_IN_EXPORT` when absent; 13+ -> <13 hashing pattern detection).
8. `rsi_billing_engine.js` — `parseBillingRecords` (`first_payment` vs later transactions, provider normalization).
9. `rsi_recovery_portal_engine.js` — `createPortalAttempt`, `draftSupportMessages` (`TEMP` Stage 1 `<= 650` chars, Stage 2 detailed draft).
10. `rsi_ai_context_engine.js` — Context minimization, forbidden secret stripping, response validator.
11. `rsi_workspace_ui.js` *(New Module 11)* — Multi-Case Sidebar, Orientation Bar, 3-Step Gateway, 6 Objective Dashboards, 9-Section Analysis Hub, Provenance Modal, non-destructive Manual Corrections Ledger.
12. `core.js` — Archive ZIP/CSV parsing engine (`processFilesList`), removed legacy PII cookie writes, fixed missing-age status (`NOT_FOUND_IN_PROVIDED_EXPORT`), added `__rsiCoreBridge` & `onRsiCoreArchiveParsed` hook.

### Build, Public Artifacts & Test Scripts
- `private/build_saas_html.js` *(New)* — Transforms `private/ai/home/index.html` into responsive RTL/LTR SaaS workspace shell.
- `private/integrate_full.js` *(Modified)* — Bundles all 11 RSI modules + `core.js`, syncs `index.html`, compiles obfuscated `core.min.js` via `javascript-obfuscator`.
- `index.html` *(Modified — public)* — Production SaaS UI loading `<script src="./core.min.js" defer></script>`.
- `core.min.js` *(Modified — public)* — Final obfuscated production bundle (`--compact true --string-array true --string-array-encoding base64`).
- `worker.js` *(Unchanged)* — Inspected live; preserved without backend modifications.
- `private/test_phase1b_restructure.js` *(New)* — End-to-end JSDOM + In-Memory IndexedDB verification suite against production `index.html` + `core.min.js`.
