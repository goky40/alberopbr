# Roblox Support Intelligence (RSI v0.4.0) — Final Operating Manual

**System Title:** Alber OPBR with Integrated Roblox Support Intelligence  
**Release:** v3.6.0-rsi-complete  
**Audience:** Users, Case Investigators, Support Specialists, and System Administrators  
**Date:** November 2026  

---

## 1. System Overview & Privacy Architecture

Roblox Support Intelligence (RSI) is an evidence-led investigation and communication platform designed to guide users through Roblox account recovery, pre-purchase security checks, moderation appeals, and billing disputes.

### 1.1 Local-First Privacy (Zero PII Cookies)
- **Database:** All case histories, account metadata, login records, and email registers are stored locally in the user's browser using **IndexedDB** (`RSI_DB_v1`).
- **Workspace Isolation:** Each browser profile receives a cryptographically random UUID v4 workspace identifier stored in the cookie `rsi_workspace_id`.
- **Zero Sensitive Cookies:** No username, email address, password, session token, or payment detail is ever written to browser cookies or transmitted to third-party analytic trackers.
- **Privacy Controls:** Users can view, export, anonymize, or permanently wipe their local workspace at any time.

---

## 2. Navigating the User Journey

The Initial User Journey (`#rsiUserJourneyCard`) provides an intelligent diagnostic funnel to identify the user's situation before drafting support requests.

```mermaid
flowchart TD
    Start["User Lands on Site"] --> Q1["Q1: File Availability State"]
    Q1 -->|"Has Data File"| Q2["Q2: Select Case Objective"]
    Q1 -->|"No Data File"| AltEvidence["Alternative Evidence Assessment"]
    Q1 -->|"Waiting for File"| PendingCase["Save Pending Case in IndexedDB"]
    Q1 -->|"Corrupted File"| CorruptGuidance["Export Re-Request Guidance"]
    
    Q2 -->|"Pre-Purchase"| BuyerFlow["Pre-Purchase Forensic Check"]
    Q2 -->|"Account Recovery"| CreatorFlow["Creator Recovery & Support Steps"]
    Q2 -->|"Lockdown / Deletion"| LockdownFlow["Data Privacy / Account Deletion"]
    
    BuyerFlow --> Handoff["AI Context Handoff (RSI-AI-CONTEXT-1.1)"]
    CreatorFlow --> Handoff
    LockdownFlow --> Handoff
```

### 2.1 File States (Q1)
1. **User has data file (`user_has_data_file`):** User possesses a GDPR / CCPA data export from Roblox.
2. **User does not have data file (`user_no_data_file`):** User has no export. The system adapts by guiding the user through receipt, portal, and email history checks without demanding an export.
3. **User is waiting for file (`user_waiting_for_file`):** Data request submitted to Roblox. The system saves the active case as a pending draft and prepares instructions for when the file arrives.
4. **Data file is corrupted / rejected (`user_file_rejected_or_corrupt`):** Explains how to submit a corrective request to Roblox privacy agents.

### 2.2 Case Objectives (Q2)
1. **Recover Compromised Account:** Regain access after credentials or 2SV have been altered.
2. **Pre-Purchase Due Diligence:** Perform forensic checks on an account before buying to identify hidden reclaim risks.
3. **Appeal Account Moderation:** Formulate evidence-based appeals for terminated or suspended accounts.
4. **Dispute Unauthorized Billing:** Separate first-payment records from subsequent charges to secure refunds.
5. **Request Account Deletion / Lockdown:** Exercise privacy rights to permanently delete or secure an account.
6. **General Support Consultation:** Guidance on technical errors or portal authentication loops.

---

## 3. Account Forensics & Evidence Management

### 3.1 Masked Email Register
Emails entered into the system are tracked with explicit, immutable roles:
- `first_added`: The chronologically earliest email address associated with the account.
- `creation`: The email used when the account was registered.
- `first_payment_billing`: Payer email on the earliest financial transaction.
- `later_billing`: Emails linked to subsequent Robux or subscription purchases.
- `seller_claims_control`: Disclosed by a seller; flagged as non-creator evidence.
- `unknown`: Default status for unverified emails to prevent false claims.

*Privacy Note:* Emails are displayed masked (`j***@example.com`) by default. Users can toggle visibility locally using the "👁️ إظهار / إخفاء" button.

### 3.2 Age Hashing & Portal Diagnostics
- **Age Transitions:** If an account's registered birthdate was ever shifted below 13 years, the system warns the user of the `AGE_TRANSITION_EMAIL_HASHING_PATTERN`. In this scenario, the Recovery Portal will fail to find the account via the original email.
- **Recovery Portal vs Support Evidence:** A failure to satisfy a 2SV prompt (Passkey, Authenticator app) on the automated web portal is **not** an official rejection from Roblox customer support. The system assists the user in packaging evidence for human agent review.

---

## 4. Case Management Controls

Located directly within the RSI case management panel on the dashboard:

| Action Button | Function |
|:---|:---|
| **قضية جديدة (New Case)** | Initializes a fresh case record in the active workspace. |
| **إعادة تسمية (Rename)** | Renames the current case title for easier organization. |
| **نسخ القضية (Duplicate)** | Clones the active case into a new record for what-if analysis. |
| **أرشفة (Archive)** | Moves a resolved or inactive case to the local archive view. |
| **حذف القضية (Delete)** | Permanently removes the active case from local IndexedDB. |
| **تصدير كملف JSON (Export)** | Downloads the case as a sanitized, portable JSON file. |
| **استيراد ملف JSON (Import)** | Restores a previously exported case JSON file. |
| **حذف ملفات تعريف الارتباط (Delete Cookies)** | Clears the workspace cookie and resets session scope. |
| **حذف جميع البيانات المحلية (Delete All Data)** | Erases all cases, workspaces, and cached keys from IndexedDB. |

---

## 5. Built-in AI Assistant Handoff

### 5.1 One-Click AI Analysis
Once account details, emails, and objectives are entered:
1. Click the **🤖 تحليل القضية بالذكاء الاصطناعي (Analyze Case with AI)** button.
2. The engine compiles the active case into the sanitized `RSI-AI-CONTEXT-1.1` specification.
3. Sensitive credentials (`.ROBLOSECURITY`, raw passwords, unmasked credit cards) are stripped.
4. The built-in AI Assistant drawer automatically opens, preloaded with a structured prompt.
5. The Gemini-powered AI responds with immediate tactical guidance, recommended evidence steps, and ready-to-send support drafts.

### 5.2 Ready-to-Send Draft Protocols (TEMP)
- **Stage 1 (Concise Ticket):** $\le 650$ characters. Used for initial ticket submission to avoid triggering automated bot filtering.
- **Stage 2 (Human Agent Review):** Comprehensive breakdown of ownership evidence, chronological receipts, and portal failure logs.

---

## 6. Offline & Air-Gapped Operation

Alber OPBR and the integrated RSI engine are fully self-contained:
- All core analytical engines, storage routines, and UI routing logic run client-side in the user's browser.
- No network access is required to parse exports, calculate IP/MAC forensics, evaluate age transitions, or draft TEMP messages.
- Network requests occur only when the user voluntarily activates the AI Assistant drawer to query Gemini.
