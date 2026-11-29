# RSI Account Database and Access Model v1.0

**Applies to:** Alber OPBR × RSI customer profiles, Roblox account index, cases, email roles, billing records, operator dashboard, and future return visits.  
**Companion documents:** `RSI_MASTER_PROJECT_PLAN_v1.3.0.md`, `ANTIGRAVITY_MASTER_EXECUTION_PROMPT_v1.3.0.md`, `RSI_DATA_MODEL_AND_MODULE_CONTRACTS_v1.3.0.md`.  
**Preferred backend candidate:** Cloudflare D1 through the existing `alberopbr` Worker, subject to staging verification.

---

## 1. Product decision

RSI will maintain a central, persistent database so a customer who returns and signs in can retrieve their previous profile and cases.

The system must not hide or star-mask:

- Roblox usernames.
- Email addresses extracted from account exports.
- First-added, creation, current, historical, recovery, support-contact, and other email-role values.
- Payer/billing email addresses.
- The role and source attached to each email address.

The complete email address is stored as the record value and shown in full in the customer's own case view and the authenticated operator dashboard.

There is no extra case type or tier based on the type of information held. Cases are organized by objective, claimant relationship, lifecycle state, and evidence.

## 2. Keep three identities separate

### 2.1 RSI customer identity

The person using the RSI website. They sign in using a verified identity-provider account. A stable internal `user_id` links their future visits to the same customer profile.

### 2.2 Roblox account subject

The Roblox username being examined. It may belong to the customer, a current holder, a prospective purchase, or another person. A Roblox username does not authenticate the RSI customer and must never grant access to a case.

### 2.3 Claimant relationship

Store the user's declared relationship separately from the evidence-based assessment:

- `CREATOR_OR_FIRST_OWNER`
- `CURRENT_HOLDER`
- `PROSPECTIVE_BUYER`
- `PURCHASER_ACCESS_LOST`
- `PAYER_OR_PARENT`
- `AUTHORIZED_REPRESENTATIVE`
- `OTHER`
- `UNKNOWN`

Ownership assessment:

- `NOT_ASSESSED`
- `USER_REPORTED`
- `EVIDENCE_SUPPORTS_CLAIM`
- `CONFLICTING_EVIDENCE`
- `INSUFFICIENT_EVIDENCE`

A user's selection is a claim, not automatic proof of original ownership. Record the evidence and reasoning used for any later assessment.

## 3. What the operator sees

The operator dashboard must provide a useful account lookup and recurrence view. Show these fields without masking:

1. Roblox username.
2. Number of times this Roblox username has been submitted to RSI (`account_submission_count`).
3. Number of visits made by the RSI customer profile where relevant (`customer_visit_count`).
4. First seen and last seen timestamps.
5. Full email addresses, each with its assigned role, source, verification/disabled status, and control status.
6. Full payer/billing email addresses, linked to the transaction and classified as first-payment or later billing only when the chronology supports it.
7. Claimant relationship selected by the user.
8. Evidence-based ownership assessment and its reason/status.
9. Case objective and lifecycle status.

The operator can open an authorized case record to review its complete case history. Every admin view, edit, export, or deletion action should be recorded in an audit log with actor, action, record ID, timestamp, and result.

## 4. What each customer sees

A signed-in customer can see the full unmasked information for cases owned by that customer's RSI profile:

- Their submitted Roblox username and case details.
- Complete email addresses and their roles.
- Complete payer/billing email addresses.
- Extracted evidence and source references.
- User-provided details and correction history.
- Timeline, findings, tickets, and drafts.
- Their own visit/case history and saved progress.

A customer must not see another customer's case, email register, payer email, receipt, ticket, evidence, notes, or AI conversation.

Knowing or entering the same Roblox username is not sufficient to access another customer's data.

## 5. Recurrence model

Do not mix customer visits with account recurrence.

### Customer visit count

`customer_visit_count` increments when the authenticated customer starts a new session after the configured inactivity threshold. A page refresh does not count as a new visit.

### Roblox account submission count

`account_submission_count` increments when a case for the normalized Roblox username is successfully saved. It can count multiple cases from one customer or cases submitted by different customers.

Store separately:

- `submission_count`.
- `distinct_customer_count`.
- `first_seen_at`.
- `last_seen_at`.

Do not display a percentage called “repeat rate” until a real formula and denominator have been defined. Counts are sufficient and must be labelled clearly.

## 6. Same username submitted by different customers

The global Roblox account index may recognize that the same normalized username appeared before and update its recurrence counters.

However:

- Do not merge two customers' cases.
- Do not copy one customer's email addresses into another customer's case.
- Do not expose one customer's payment records, receipts, tickets, notes, or evidence to another customer.
- Keep each case associated with its authenticated `user_id`.
- Only the operator can review cross-customer recurrence metadata and open individual cases through protected admin access.

This is essential when the same account appears in both an owner recovery case and a buyer due-diligence case.

## 7. Database candidate and current Cloudflare baseline

The current checked-in `wrangler.jsonc` contains:

- Worker name: `alberopbr`.
- Main script: `worker.js`.
- AI binding: `AI`.
- KV binding: `ALBER_CACHE`.

It did not contain a D1 binding at the time this plan was prepared. Do not claim that a central database already exists.

Preferred target: Cloudflare D1 through a new Worker binding such as `RSI_DB`, after verifying account capability and staging tests. D1 is a relational SQL database accessible to Workers through an environment binding. Its migration system supports versioned SQL migration files.

Official references:

- D1 setup and binding: https://developers.cloudflare.com/d1/get-started/
- Worker D1 API: https://developers.cloudflare.com/d1/worker-api/d1-database/
- SQL migrations: https://developers.cloudflare.com/d1/reference/migrations/
- D1 backups/time travel: https://developers.cloudflare.com/d1/reference/time-travel/

Do not use the existing KV namespace as the authoritative relational case database. Keep it for its verified cache/temporary uses unless the code audit demonstrates otherwise.

## 8. Data flow

1. Customer signs in through a verified identity provider.
2. Worker validates the session and resolves the internal `user_id`.
3. Customer creates or opens a case. Worker enforces that the case belongs to that `user_id`.
4. The browser parses the original `access-results.zip` locally using the existing parser.
5. RSI normalizes parsed rows while retaining original values, timestamps, file names, row references, and extraction provenance.
6. The customer chooses to save/sync the case to their RSI profile after the website explains what structured information is saved.
7. Worker validates the request and stores structured case records in D1, including full email and payer-email values.
8. IndexedDB keeps a local cache/offline queue and can re-sync after reconnection.
9. When the customer returns and authenticates, the website retrieves only their profile and their own cases.
10. The operator dashboard retrieves recurrence metadata and authorized case details through separate protected API routes.

The original ZIP binary is not uploaded or archived by default. A future raw-file archive feature would require a separate storage and retention design.

## 9. Proposed relational tables

| Table | Core columns / purpose |
|---|---|
| `rsi_users` | `user_id`, `auth_provider`, `auth_subject`, `verified_email`, `created_at`, `last_login_at`, `last_seen_at`, `visit_count`, `account_status`, `notice_version_accepted` |
| `rsi_workspaces` | `workspace_id`, `user_id`, `created_at`, `last_opened_at`, local sync metadata |
| `roblox_accounts` | `roblox_account_id`, `normalized_username`, `display_username`, `first_seen_at`, `last_seen_at`, `submission_count`, `distinct_customer_count` |
| `rsi_cases` | `case_id`, `user_id`, `roblox_account_id`, `schema_version`, objective, claimant relationship, ownership assessment, lifecycle status, timestamps |
| `case_emails` | `email_id`, `case_id`, full `email_address`, roles, verification status, disabled status, control status, Portal outcome, source refs, timestamps |
| `billing_records` | `payment_id`, `case_id`, provider, transaction reference/date, full `payer_email`, billing sequence, source refs |
| `case_evidence` | `evidence_id`, `case_id`, source file/record/field, raw value, normalized value, classification, timestamps, extraction method |
| `case_events` | `event_id`, `case_id`, event type, source/normalized timestamps, evidence refs |
| `analysis_runs` | `run_id`, `case_id`, engine ID/version, status, findings, evidence refs, warnings, limitations |
| `portal_attempts` | attempt ID, case ID, method, observed challenge, outcome, timestamp, source classification |
| `support_tickets` | ticket ID, case ID, exact ticket number, channel, messages/replies, dates, status/outcome |
| `ai_conversations` | conversation ID, case ID, provider/model, context schema version, messages/metadata needed for continuity |
| `customer_activity` | activity ID, user ID, session start, session end, visit increment marker |
| `admin_audit_log` | event ID, admin ID, action, record ID, timestamp, result |

All customer-owned tables must enforce ownership directly or through a database relationship that is checked by the Worker. Add indexes for `user_id`, `case_id`, normalized username, timestamps, and foreign keys as appropriate.

## 10. Authentication and authorization requirements

### Customer authentication

- Choose a trusted authentication provider after inspecting existing project capabilities.
- Use a verified identity/email and stable provider subject.
- Do not build an improvised plaintext-password system.
- Do not use Roblox credentials to authenticate the RSI customer.
- Session validation must happen server-side in the Worker/API.

### Operator authentication

- Operator/admin access is separate from customer access.
- Use an administrator allowlist and strong sign-in; use Cloudflare Access/MFA where compatible with the deployment topology.
- The frontend cannot grant itself admin privileges.
- Every admin endpoint independently validates administrator identity.

### API isolation

- Every customer query is scoped to the authenticated `user_id`.
- Case IDs are not authorization tokens.
- Guessing a username or case ID must never return another customer's data.
- Admin routes are separate and audited.
- Use parameterized SQL.
- Rate-limit sign-in, save, lookup, and admin endpoints.

## 11. Full email and payer-email display rules

- Store the complete address as a normal database value.
- Show the full address in the customer's own case view.
- Show the full address and role in the operator dashboard.
- Show the full payer email in the relevant billing record.
- Do not insert `***` masking in the normal case, email register, billing view, operator index, or reports.
- Do not replace the stored address with a hash.
- Email role, verification status, disabled status, user control claim, and Portal result remain separate fields.
- A later payer email must never be reassigned to the first payment when the first payer is unknown.

For AI, exact emails may be included when required by the selected task; the preview must display their exact values before transmission. Never send Roblox passwords, OTPs, backup codes, authenticator secrets, `.ROBLOSECURITY`, tokens, private keys, or full card data.

## 12. Notice, retention, correction, and deletion

Before the first central save, show a plain-language data notice that identifies:

- Which customer profile and case information are stored.
- That full email and payer-email addresses are retained and displayed to that customer and authorized operator.
- That structured parsed results are saved to the RSI database for future continuity.
- That the original ZIP binary is not stored by default.
- Which providers/services host or process the records.
- The purpose of storage and how the customer can access, correct, export, or request deletion.
- The configured retention period or review schedule.

The retention period must be chosen and configured before production customer records are accepted. Do not promise to remember all records forever without a defined review and deletion policy. A deleted customer profile must trigger the defined deletion/anonymization cascade and recurrence-index recalculation.

## 13. Migration and acceptance tests

- Add versioned SQL migrations; never make manual production schema edits without a migration.
- Test migrations against a disposable/staging database first.
- Verify backup and restore before destructive operations.
- Test customer A and customer B with the same Roblox username and different email/billing records.
- Verify each customer can only see their own records.
- Verify the operator can see username, recurrence counts, complete emails and payer emails.
- Verify customer visit count and account submission count increment independently.
- Verify a customer signs out, returns, signs in, and retrieves their previous case.
- Verify a customer signs in on a second device and retrieves their own cases.
- Verify a guessed case ID or username does not bypass ownership checks.
- Verify full email addresses are not masked in the UI or stored values.
- Verify a missing payer email remains missing.
- Verify no password/OTP/backup code/session token/`.ROBLOSECURITY`/full card data is stored.
- Verify the original ZIP remains local unless a separately approved raw-file archive feature is implemented.

