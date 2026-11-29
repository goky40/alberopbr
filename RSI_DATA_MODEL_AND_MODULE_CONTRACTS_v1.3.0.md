# RSI Data Model and Module Contracts v1.3.0

This document defines the implementation boundaries shared by the RSI application. Version 1.3.0 adds authenticated customer ownership, central persistence, recurrence tracking, claimant/ownership separation, full unmasked email and payer-email values, and customer/operator access contracts. Evidence classification and Finding classification remain separate enumerations. HTML/CSS presentation is specified separately in `RSI_UI_DESIGN_SYSTEM_AND_CSS_ARCHITECTURE_v1.2.0.md`; domain engines must not depend on CSS classes or page layout. Verify existing source APIs before adapting them. Do not duplicate a working implementation merely to match these proposed names.

**Case model rule:** Do not add case labels or tiers unrelated to the selected objective, claimant relationship, lifecycle status, or evidence state. Customer identity and Roblox account identity are separate entities. The system stores the exact email and payer-email values and shows them unmasked to the customer who owns the case and to authorized operators.

## 1. Shared result envelope

Every domain engine should return a predictable envelope:

```json
{
  "engine_id": "RSI-EXAMPLE",
  "engine_version": "1.0.0",
  "run_id": "uuid",
  "case_id": "case-uuid",
  "status": "COMPLETED",
  "findings": [],
  "evidence_refs": [],
  "warnings": [],
  "limitations": [],
  "errors": [],
  "generated_at": "ISO-8601 timestamp"
}
```

Allowed status values should include `NOT_RUN`, `RUNNING`, `COMPLETED`, `COMPLETED_WITH_WARNINGS`, `BLOCKED`, and `FAILED`.

Finding classification is distinct from Evidence classification. Use only these Finding values: `EXTRACTED_FACT`, `USER_REPORTED`, `INFERENCE`, `UNKNOWN`, or `WARNING`.

An Evidence record classification uses only: `EXTRACTED`, `USER_REPORTED`, `USER_CORRECTED`, `INFERRED`, or `UNKNOWN`. Do not reuse one enum in the other object.

A finding must contain:

- Stable `finding_id`.
- `code` and human-readable title/summary.
- `classification`: `EXTRACTED_FACT`, `USER_REPORTED`, `INFERENCE`, `UNKNOWN`, or `WARNING`.
- `evidence_refs[]`.
- `limitations[]`.
- `confidence_label` such as `HIGH`, `MEDIUM`, `LOW`, `UNASSESSED`, with explanation.
- Rule/engine version.

Do not manufacture numeric confidence percentages unless a separately validated statistical model exists and the UI explains its calibration.

## 2. Customer identity and persistence contract

The app has two distinct identities:

- `RSI customer`: the authenticated person using the RSI service. Identified by a verified authentication-provider subject and stable internal `user_id`.
- `Roblox account subject`: the Roblox username being examined. This may relate to an original creator, current holder, prospective buyer, purchaser, payer/parent, or another representative. A Roblox username is not an authentication credential for RSI.

The server is the authoritative persistent store. IndexedDB is a local cache/offline queue only. Case schema target is `RSI-CASE-2.2`; legacy `RSI-CASE-2.1` data must pass the documented migration.

```json
{
  "user_id": "uuid",
  "auth_provider": "configured-provider",
  "auth_subject": "immutable-provider-subject",
  "verified_email": "customer@example.com",
  "created_at": "ISO-8601",
  "last_login_at": "ISO-8601",
  "last_seen_at": "ISO-8601",
  "visit_count": 0,
  "account_status": "ACTIVE",
  "notice_version_accepted": "RSI-DATA-NOTICE-1.0"
}
```

Authentication-provider passwords are not stored by RSI. Do not trust a `user_id`, customer role, or administrator flag sent by the browser; resolve the authenticated identity in the Worker.

## 3. Roblox account recurrence index contract

This index supports the operator's ability to recognize repeated submissions of the same Roblox username without exposing one customer's case contents to another customer.

```json
{
  "roblox_account_id": "uuid",
  "normalized_username": "chief_general0",
  "display_username": "Chief_general0",
  "first_seen_at": "ISO-8601",
  "last_seen_at": "ISO-8601",
  "submission_count": 0,
  "distinct_customer_count": 0
}
```

The operator dashboard may show the username, submission count, distinct customer count, first/last seen timestamps, and linked full email/payer-email values from case records that the operator is authorized to inspect. This index does not grant customers access to other customers' case records.

Keep two counters separate:

- `customer_visit_count`: authenticated sessions/visits by an RSI customer.
- `account_submission_count`: RSI case submissions for a normalized Roblox username.

Define a visit as a new authenticated session after the configured inactivity threshold, not every page refresh. Define a submission as a successfully saved case linked to that Roblox account. Never call a count a percentage/rate without a defined denominator.

## 4. Claimant relationship and ownership assessment

Store the user's stated relationship separately from an evidence-based assessment.

Allowed claimant relationship values:

- `CREATOR_OR_FIRST_OWNER`
- `CURRENT_HOLDER`
- `PROSPECTIVE_BUYER`
- `PURCHASER_ACCESS_LOST`
- `PAYER_OR_PARENT`
- `AUTHORIZED_REPRESENTATIVE`
- `OTHER`
- `UNKNOWN`

Allowed ownership assessment values:

- `NOT_ASSESSED`
- `USER_REPORTED`
- `EVIDENCE_SUPPORTS_CLAIM`
- `CONFLICTING_EVIDENCE`
- `INSUFFICIENT_EVIDENCE`

Do not infer original ownership from username knowledge, current access, payment alone, or a customer-selected role. Preserve evidence links and the reason for each assessment.

## 5. Case root (conceptual contract)

```json
{
  "schema_version": "RSI-CASE-2.2",
  "case_id": "uuid",
  "user_id": "authenticated-rsi-customer-uuid",
  "roblox_account_id": "indexed-roblox-account-uuid",
  "created_at": "ISO-8601",
  "updated_at": "ISO-8601",
  "account": {
    "username": null,
    "display_name": null
  },
  "objective": null,
  "claimant": {
    "relationship": "UNKNOWN",
    "details": null
  },
  "ownership_assessment": {
    "status": "NOT_ASSESSED",
    "reason": null,
    "evidence_refs": []
  },
  "intake": {
    "data_file_status": "NOT_PROVIDED",
    "current_stage": "GATEWAY"
  },
  "lifecycle_status": "DRAFT",
  "evidence_refs": [],
  "analysis_run_refs": [],
  "timeline_refs": [],
  "support_refs": [],
  "ai_conversation_ref": null,
  "edit_history_refs": []
}
```

This is the target `RSI-CASE-2.2` contract. Migrate legacy `RSI-CASE-2.1` records deterministically by attaching the authenticated `user_id`, resolving/creating `roblox_account_id`, preserving existing claimant fields as user-reported relationship values, and initializing ownership assessment as `NOT_ASSESSED`. Do not silently claim that legacy cases have verified ownership.

## 6. Evidence contract

```json
{
  "evidence_id": "uuid",
  "case_id": "case-uuid",
  "classification": "EXTRACTED",
  "source": {
    "archive_name": "access-results.zip",
    "file_name": "data-file-9.csv",
    "record_reference": "row-or-record-key",
    "field_name": "email"
  },
  "raw_value": "original value retained in the authenticated case database after save",
  "normalized_value": "normalized value when safe",
  "source_timestamp": "original timestamp",
  "timezone": null,
  "extraction_method": "parser/rule identifier",
  "created_at": "ISO-8601"
}
```

Raw values must not be overwritten. User corrections are linked records with actor/source and edit timestamp.

## 7. Email record contract

Roles are independent from verification and control:

```json
{
  "email_id": "uuid",
  "case_id": "case-uuid",
  "address": "full unmasked email address",
  "roles": ["UNKNOWN"],
  "verification_status": "UNKNOWN",
  "disabled_status": "UNKNOWN",
  "control_status": "UNKNOWN",
  "portal_outcome": "NOT_TESTED",
  "source_evidence_refs": [],
  "user_corrections": []
}
```

Canonical roles:

- `FIRST_ADDED`
- `CREATION_EMAIL`
- `HISTORICAL`
- `CURRENT`
- `FIRST_PAYMENT_BILLING`
- `LATER_BILLING`
- `RECOVERY`
- `SUPPORT_CONTACT`
- `UNKNOWN`

Never infer `CREATION_EMAIL` from `FIRST_ADDED` unless a separately verified rule and source support it. A first verified email is a derived fact/attribute, not a synonym for first-added or creation email. Store the underlying evidence and derivation separately. Keep the complete address in storage and display it unmasked in the owning customer's case view and authorized operator view.

## 8. Billing record contract

```json
{
  "payment_id": "uuid",
  "case_id": "case-uuid",
  "provider": "UNKNOWN",
  "transaction_reference": null,
  "transaction_timestamp": null,
  "payer_email": null,
  "billing_sequence": "UNKNOWN",
  "payer_email_status": "NOT_PROVIDED",
  "source_evidence_refs": []
}
```

`billing_sequence` may be `FIRST_PAYMENT_BILLING`, `LATER_BILLING`, or `UNKNOWN` only when chronological evidence justifies the assignment. Do not borrow a later payer email to fill a missing first payer email. Preserve and display the complete payer email address when the export or user-provided evidence includes it.

## 9. Timeline event contract

Every timeline event must preserve:

- `event_id`, `case_id`, `event_type`.
- `source_timestamp_raw`.
- `normalized_timestamp` (UTC or a documented normalized representation).
- Original timezone/offset, if present.
- `source_evidence_refs[]`.
- `classification` and limitations.
- `display_summary`.

Events from different sources must not be merged if their underlying records are not demonstrably the same event.

## 10. Portal attempt and support ticket contracts

A Portal attempt should record the observed sequence, not assume a final recovery result:

- Date/time.
- Method entered/selected.
- Whether the user says a code was received.
- Next challenge shown.
- Exact error/visible outcome.
- Source classification (`USER_REPORTED` unless imported from an actual source).

A support ticket should record:

- Exact ticket identifier supplied by the user or source.
- Channel.
- Opened/updated/closed timestamps.
- Incoming and outgoing messages.
- Agent label if known.
- Status and outcome.
- Evidence links.

Never generate ticket IDs or pretend a Portal challenge is a human Support decision.

## 11. Presentation boundary

- HTML owns semantic document structure and accessible labels.
- CSS owns layout, appearance, responsive rules, motion, and RTL/LTR presentation.
- JavaScript owns application state, navigation, event behavior, parsing, and engine orchestration.
- Domain engine outputs must remain structured data and must never contain CSS/HTML presentation instructions.
- The UI may render engine outputs but must not duplicate forensic calculations in CSS or presentation-only JavaScript.

## 12. Module responsibilities

| Module | Input | Output | Must not do |
|---|---|---|---|
| `RSI-CORE` | Active case, objective, module contracts | Orchestration decisions | Invent facts or mix cases |
| `RSI-INTAKE` | Gateway answers, claimant input | Validated intake state | Force irrelevant fields |
| `RSI-FORENSICS` | Browser-local archive parsing | Structured extracted records and source refs, persisted to the authenticated case database after save | Upload/archive original ZIP binary by default |
| `RSI-EMAIL` | Email evidence | Email records with separate role/status fields | Collapse roles and statuses |
| `RSI-BILLING` | Payment records/receipts | First/later billing findings | Guess missing payer email |
| `RSI-DEVICE` | Export session/device/IP records | Objective comparison indicators | Read visitor MAC or claim identity proof |
| `RSI-AGE` | Explicit age-related source records | Evidence-backed transition findings | Infer a transition from absent data |
| `RSI-TIMELINE` | Events from active case | Ordered events with provenance | Destroy original timestamps |
| `RSI-EVIDENCE` | Evidence and engine findings | Evidence ledger and conflict links | Overwrite raw evidence |
| `RSI-RECOVERY` | User-observed Portal attempts | Portal diagnostic record | Equate Portal failure with Support rejection |
| `RSI-MODERATION` | Moderation records and user statements | Moderation workflow | Misclassify without evidence |
| `RSI-COMMS` | Verified case facts and selected stage | TEMP message draft | Invent ticket/account details |
| `RSI-AI` | Explicitly selected active-case context | Context and validated response | Send credentials or another case context; silently transmit without user action |
| `RSI-TRANSFER` | Selected case and export policy | Validated JSON export/import | Export prohibited authentication credentials or unrelated customer records |
| `RSI-LEARNING` | User-confirmed outcomes | Versioned lessons | Treat model inference as confirmed truth |
| `RSI-MAINT` | Versions, diagnostics, migrations | Health and maintenance state | Silently rewrite case data |

## 13. Central database and access contract

The preferred database candidate is Cloudflare D1 connected to the existing Worker using a binding such as `RSI_DB`, after confirming account availability and successful staging tests. The current repository's Wrangler configuration contains an AI binding and `ALBER_CACHE` KV, but no D1 binding; do not claim a central database exists until provisioned and verified.

Suggested relational tables:

| Table | Core purpose |
|---|---|
| `rsi_users` | Authenticated customer identity, verified sign-in email, visit counters, status, notice version |
| `rsi_workspaces` | Device/workspace pointers linked to `user_id` |
| `roblox_accounts` | Normalized username index and recurrence counters |
| `rsi_cases` | Customer-owned case, objective, claimant relationship, ownership assessment, lifecycle |
| `case_emails` | Full email address, roles, verification/disabled/control status, source refs, timestamps |
| `billing_records` | Provider, transaction reference/date, full payer email, first/later sequence, evidence refs |
| `case_evidence` | Source file/record, original and normalized values, classification, timestamps |
| `case_events` | Timeline events and provenance |
| `analysis_runs` | Engine, version, status, findings, evidence refs |
| `portal_attempts` | Observed Recovery Portal steps and outcomes |
| `support_tickets` | Exact ticket IDs, channels, messages, replies, dates, status |
| `ai_conversations` | Case-scoped conversation references and versioned context records |
| `customer_activity` | Authenticated visit/session count metadata |
| `admin_audit_log` | Operator, action, record ID, timestamp, result (not full case payloads) |

Every customer-owned table must include `user_id` directly or derive it through an enforced foreign-key relationship. Every customer API query must enforce the authenticated `user_id`. Admin queries must use a separate protected route and verified admin identity.

Database behavior:

- Use SQL migrations with versioned filenames.
- Use prepared/parameterized statements.
- Use foreign keys and indexes for case ownership and normalized account lookup.
- Keep case rows separate even when multiple customers submit the same Roblox username.
- Keep full email and payer-email values in normal columns; no star-masked storage and no display hashing.
- Store provenance so every extracted value can be traced to its source file/record.
- Keep raw ZIP binary out of D1 by default; save structured parsed records and case details.
- Use staging and production databases separately.
- Back up and test restore before schema changes or deletion operations.

## 14. API access rules

Recommended API contract families (adapt route naming to the existing Worker without breaking existing routes):

- `GET /api/me` — current authenticated customer profile and own case counts.
- `GET /api/cases` — only the authenticated customer's cases.
- `POST /api/cases` — create a case owned by the authenticated customer, ignoring any client-supplied owner ID.
- `GET /api/cases/:caseId` — enforce owner check before returning full case/email/billing data.
- `PATCH /api/cases/:caseId` — enforce owner check and append edit history.
- `POST /api/cases/:caseId/parsed-records` — save structured parser output after customer save action.
- `DELETE /api/cases/:caseId` — delete only the customer's case, subject to retention policy.
- `GET /api/admin/account-index` — admin-only recurrence index and requested full email/payer-email metadata.
- `GET /api/admin/cases/:caseId` — admin-only authorized case detail view, with audit record.

Never rely on hidden buttons or frontend checks as authorization. The Worker must validate authentication and ownership for every protected route.

## 15. AI context contract

Preserve `RSI-AI-CONTEXT-1.1` if it is already implemented and compatible. If changes are needed, version the contract explicitly.

Minimum safeguards:

- Include the active `case_id` and schema version.
- Include only fields required for the selected task.
- Exclude passwords, OTPs, backup codes, authenticator secrets, cookies, `.ROBLOSECURITY`, tokens, private keys, and full card data.
- Do not mask email or payer-email values in RSI storage or UI. For AI transmission, include complete email addresses when the selected task requires them, show their exact values in the payload preview, and send only after the customer confirms. Never send credentials, OTPs, or unrelated case records.
- Label extracted vs user-reported vs inferred information.
- Include source references/limitations for key findings.
- Generate only after an explicit user action and visible notice. Show a preview of the exact context fields/categories to be transmitted and permit cancellation before the network request.
- Keep conversation history scoped to the active case.
- Validate response structure and reject changes to established case facts/claimant role.

## 16. Compatibility and migration

For every schema or contract update:

1. Identify old version(s).
2. Write a deterministic migration.
3. Preserve raw evidence and provenance.
4. Create a backup before destructive transformation.
5. Test migration on copies of representative cases.
6. Verify export/import round-trip.
7. Document rollback and downgrade limitations.

Never silently reinterpret a legacy email role or billing record.
