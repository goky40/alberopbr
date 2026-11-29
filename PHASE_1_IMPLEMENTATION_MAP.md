# PHASE 1: IMPLEMENTATION MAP & ARCHITECTURE
**Document:** `PHASE_1_IMPLEMENTATION_MAP.md`  
**Date:** 2026-11-29  
**Specification:** `RSI_ANTIGRAVITY_SPEC_v1.1.0.md` & `ANTIGRAVITY — RSI PHASE 1 IMPLEMENTATION`  
**Status:** COMPLETE — PHASE 1 FOUNDATION BOUNDARY DEFINED

---

## 1. System Integration Architecture

The Phase 1 Foundation is structured as a set of decoupled modular engines loaded in the browser environment, exposing clean APIs on the global `window` object and interacting directly with `IndexedDB` (`RSI_DB_v1`).

```mermaid
flowchart TD
    subgraph Browser ["Client Browser (Session & Workspace)"]
        WS_COOKIE["Cookie: rsi_workspace_id (UUID v4)"]
        
        subgraph Phase1_UI ["Phase 1 User Interface"]
            JOURNEY["Initial Journey Card (#rsiUserJourneyCard)<br/>• Q1: Data File (4 States)<br/>• Q2: Objectives (6 Branches)<br/>• Target Account Info<br/>• Email Register (Masked / Reveal)"]
            CASE_BAR["Case Controls Toolbar (#savedCasesBar)<br/>• New • Rename • Duplicate • Archive<br/>• Delete • Export JSON • Import JSON<br/>• Delete Cookies • Delete All Data"]
        end

        subgraph Core_Engines ["RSI Phase 1 Core Engines"]
            MOD1["Module 1: RsiLocalStorage<br/>(IndexedDB RSI_DB_v1)"]
            MOD2["Module 2: RsiCaseContext<br/>(Schema RSI-CASE-2.1)"]
            MOD3["Module 3: RsiEmailRoleEngine<br/>(9 Roles & Control States)"]
            MOD4["Module 4: RsiUserJourney<br/>(State Controller)"]
            MOD_PRIV["Privacy Manager: RsiPrivacyManager<br/>(Masking & Sanitization)"]
        end

        subgraph Storage_Layers ["Local Persistence"]
            IDB[("IndexedDB: RSI_DB_v1<br/>• workspaces • cases<br/>• emails • edit_history<br/>• evidence • timeline")]
            LS[("LocalStorage<br/>Non-sensitive UI pointers only")]
        end

        subgraph Existing_Systems ["Preserved Existing Features (Untouched)"]
            DROPZONE["Dropzone & Forensic Parsers<br/>(JSZip, PapaParse, Pako)"]
            TABS["Analysis Tabs 1–5<br/>(Forensic, Security, Age, Portal)"]
            AI_CHAT["Existing AI Chat (Tab 6)<br/>(Cloudflare Worker / Gemini)"]
        end
    end

    WS_COOKIE --> MOD1
    JOURNEY --> MOD4
    JOURNEY --> MOD3
    CASE_BAR --> MOD1
    MOD4 --> MOD2
    MOD3 --> MOD2
    MOD1 <--> IDB
    MOD_PRIV --> JOURNEY
    MOD_PRIV --> MOD1
    DROPZONE -.-> MOD2
```

---

## 2. Component Inventory & Locations

| Component | Source File | Distribution Bundle | Primary Function |
|---|---|---|---|
| **RSI_LOCAL_STORAGE** | `private/ai/home/rsi_local_storage.js` | `core.min.js` | IndexedDB manager, workspace isolation, CRUD, JSON transfer, secure purge |
| **RSI_PRIVACY_MANAGER**| `private/ai/home/rsi_privacy_manager.js`| `core.min.js` | Safe DOM escaping, PII masking (email/IP/card/receipt), secret filtering |
| **RSI_CASE_CONTEXT** | `private/ai/home/rsi_case_context.js` | `core.min.js` | `RSI-CASE-2.1` schema validator, immutable raw provenance, edit audit trail |
| **RSI_EMAIL_ROLE_ENGINE**| `private/ai/home/rsi_email_role_engine.js`| `core.min.js` | 9 independent email roles, control claims, Portal results |
| **RSI_USER_JOURNEY** | `private/ai/home/rsi_user_journey.js` | `core.min.js` | Q1 4 file states, Q2 6 objectives, target account metadata, pending cases |
| **RSI_RUNTIME_GLUE** | `private/integrate_phase1.js` | `core.min.js` | DOM bindings, event listeners, i18n synchronization, startup restoration |
| **USER_INTERFACE** | `private/ai/home/index.html` | `index.html` | `#rsiUserJourneyCard` & enhanced `#savedCasesBar` |

---

## 3. Data Flow & Boundaries

### 3.1 Initial Case Intake Flow
1. **Startup (`DOMContentLoaded`):**
   * `RsiLocalStorage.getOrInitWorkspace()` verifies or creates the `rsi_workspace_id` cookie.
   * Active workspace cases are loaded from `RSI_DB_v1`.
   * If legacy LocalStorage cases (`alber_rsi_saved_cases_v3`) exist, they are migrated once to IndexedDB.
   * Active case is populated into `window.setActiveRsiCase(caseObj)`.
2. **User Answers Question 1 (Data File Availability):**
   * If `YES_AVAILABLE`: Dropzone is highlighted; user can drop ZIP/CSVs.
   * If `WAITING_FOR_FILE`, `NO_NOT_AVAILABLE`, or `NOT_SURE_WHAT_FILE_IS`: User continues without being blocked or forced to upload.
3. **User Answers Question 2 (Session Objective):**
   * Objective is assigned to `case.user_objective` (1 to 6).
   * Automatically synchronizes with legacy scenario router where appropriate.
4. **Target Account & Email Roles:**
   * Permanent Roblox `@username` and Display Name entered.
   * Claimant Role selected.
   * Emails added with discrete roles (`FIRST_ADDED`, `CREATION_EMAIL`, etc.) and control states.
   * Emails are masked by default (`p***e@g***l.com`) with reveal toggle.
5. **Pending Case Persistence:**
   * User can click `btnSavePendingCase` at any point to save to IndexedDB without requiring an archive.

### 3.2 Evidence Extraction & Provenance Boundary
* When an archive is dropped, existing parsers (`handleZipSelect`) parse CSVs into memory.
* Extracted values are saved into `raw_extracted_evidence` inside `RsiCaseContext`.
* Any manual edits made by the user are stored in `user_corrections`, leaving the raw evidence completely unaltered.

---

## 4. Phase 2 Integration Points (Future Boundary)

The following integration points are cleanly prepared for Phase 2:

1. **Forensic Analyzers (`RSI-FORENSICS`):**
   * *Boundary:* Phase 1 saves raw archive metadata and extracted fields in `raw_extracted_evidence`.
   * *Phase 2 Hook:* The deep analyzers (IP subnet matching, predictive MAC matching, age hash transition analysis) will consume `case.raw_extracted_evidence` and output forensic findings into `case.forensic_findings`.
2. **Full AI Context Handoff (`RSI-COMMS`):**
   * *Boundary:* Phase 1 leaves the existing AI Chat (`worker.js` / Gemini) completely untouched and does not transmit case data.
   * *Phase 2 Hook:* Phase 2 will introduce an explicit "Send Case to Assistant" action that formats a sanitized case summary using `RsiPrivacyManager.sanitizeForExport()` and passes it to the AI Chat endpoint.
3. **Advanced Recovery & Moderation Engines (`RSI-RECOVERY` / `RSI-MODERATION`):**
   * *Boundary:* Phase 1 establishes the 6 objectives and claimant roles.
   * *Phase 2 Hook:* Specialized recovery decision trees (e.g. GDPR deletion letter generation, ToS-compliant refund pathways, ban appeal drafting) will bind to the confirmed objective and claimant role.

---

## 5. Security & Isolation Invariants

* **Invariant 1:** Zero PII in cookies. Only `rsi_workspace_id` (UUID v4) is stored.
* **Invariant 2:** Zero secrets in storage. Passwords, session cookies, OTPs, and `.ROBLOSECURITY` are strictly rejected by `RsiPrivacyManager`.
* **Invariant 3:** Workspace isolation is strictly enforced. Deleting cookies or opening a new profile guarantees an empty, uncontaminated workspace.
* **Invariant 4:** Raw forensic evidence is immutable; user corrections are recorded with full audit provenance.
