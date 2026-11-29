# RSI Data Model and Module Contracts v1.0

This document defines the implementation boundaries shared by the RSI application. HTML/CSS presentation is specified separately in `RSI_UI_DESIGN_SYSTEM_AND_CSS_ARCHITECTURE_v1.0.md`; domain engines must not depend on CSS classes or page layout. Verify existing source APIs before adapting them. Do not duplicate a working implementation merely to match these proposed names.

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

A finding must contain:

- Stable `finding_id`.
- `code` and human-readable title/summary.
- `classification`: `EXTRACTED_FACT`, `USER_REPORTED`, `INFERENCE`, `UNKNOWN`, or `WARNING`.
- `evidence_refs[]`.
- `limitations[]`.
- `confidence_label` such as `HIGH`, `MEDIUM`, `LOW`, `UNASSESSED`, with explanation.
- Rule/engine version.

Do not manufacture numeric confidence percentages unless a separately validated statistical model exists and the UI explains its calibration.

## 2. Case root (conceptual contract)

```json
{
  "schema_version": "RSI-CASE-2.1",
  "case_id": "uuid",
  "workspace_id": "opaque-workspace-uuid",
  "created_at": "ISO-8601",
  "updated_at": "ISO-8601",
  "account": {
    "username": null,
    "display_name": null
  },
  "objective": null,
  "claimant": {
    "role": "UNKNOWN",
    "details": null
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

This is a conceptual reference, not permission to replace a working schema without migration. Keep schema validation strict and migrations explicit.

## 3. Evidence contract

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
  "raw_value": "original value retained locally",
  "normalized_value": "normalized value when safe",
  "source_timestamp": "original timestamp",
  "timezone": null,
  "extraction_method": "parser/rule identifier",
  "created_at": "ISO-8601"
}
```

Raw values must not be overwritten. User corrections are linked records with actor/source and edit timestamp.

## 4. Email record contract

Roles are independent from verification and control:

```json
{
  "email_id": "uuid",
  "case_id": "case-uuid",
  "address": "local value",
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

Never infer `CREATION_EMAIL` from `FIRST_ADDED` unless a separately verified rule and source support it. A first verified email is a derived fact/attribute, not a synonym for first-added or creation email. Store the underlying evidence and derivation separately.

## 5. Billing record contract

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

`billing_sequence` may be `FIRST_PAYMENT_BILLING`, `LATER_BILLING`, or `UNKNOWN` only when chronological evidence justifies the assignment. Do not borrow a later payer email to fill a missing first payer email.

## 6. Timeline event contract

Every timeline event must preserve:

- `event_id`, `case_id`, `event_type`.
- `source_timestamp_raw`.
- `normalized_timestamp` (UTC or a documented normalized representation).
- Original timezone/offset, if present.
- `source_evidence_refs[]`.
- `classification` and limitations.
- `display_summary`.

Events from different sources must not be merged if their underlying records are not demonstrably the same event.

## 7. Portal attempt and support ticket contracts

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

## 8. Presentation boundary

- HTML owns semantic document structure and accessible labels.
- CSS owns layout, appearance, responsive rules, motion, and RTL/LTR presentation.
- JavaScript owns application state, navigation, event behavior, parsing, and engine orchestration.
- Domain engine outputs must remain structured data and must never contain CSS/HTML presentation instructions.
- The UI may render engine outputs but must not duplicate forensic calculations in CSS or presentation-only JavaScript.

## 9. Module responsibilities

| Module | Input | Output | Must not do |
|---|---|---|---|
| `RSI-CORE` | Active case, objective, module contracts | Orchestration decisions | Invent facts or mix cases |
| `RSI-INTAKE` | Gateway answers, claimant input | Validated intake state | Force irrelevant fields |
| `RSI-FORENSICS` | Local archive and parsed files | Raw/normalized records and source refs | Upload raw archive to cloud |
| `RSI-EMAIL` | Email evidence | Email records with separate role/status fields | Collapse roles and statuses |
| `RSI-BILLING` | Payment records/receipts | First/later billing findings | Guess missing payer email |
| `RSI-DEVICE` | Export session/device/IP records | Objective comparison indicators | Read visitor MAC or claim identity proof |
| `RSI-AGE` | Explicit age-related source records | Evidence-backed transition findings | Infer a transition from absent data |
| `RSI-TIMELINE` | Events from active case | Ordered events with provenance | Destroy original timestamps |
| `RSI-EVIDENCE` | Evidence and engine findings | Evidence ledger and conflict links | Overwrite raw evidence |
| `RSI-RECOVERY` | User-observed Portal attempts | Portal diagnostic record | Equate Portal failure with Support rejection |
| `RSI-MODERATION` | Moderation records and user statements | Moderation workflow | Misclassify without evidence |
| `RSI-COMMS` | Verified case facts and selected stage | TEMP message draft | Invent ticket/account details |
| `RSI-AI` | Explicitly selected sanitized case context | Context and validated response | Send secrets or another case context |
| `RSI-TRANSFER` | Selected case and export policy | Validated JSON export/import | Export hidden credentials |
| `RSI-LEARNING` | User-confirmed outcomes | Versioned lessons | Treat model inference as confirmed truth |
| `RSI-MAINT` | Versions, diagnostics, migrations | Health and maintenance state | Silently rewrite case data |

## 10. AI context contract

Preserve `RSI-AI-CONTEXT-1.1` if it is already implemented and compatible. If changes are needed, version the contract explicitly.

Minimum safeguards:

- Include the active `case_id` and schema version.
- Include only fields required for the selected task.
- Exclude passwords, OTPs, backup codes, authenticator secrets, cookies, `.ROBLOSECURITY`, tokens, private keys, and full card data.
- Mask or omit unnecessary email/phone/IP values according to the handoff purpose.
- Label extracted vs user-reported vs inferred information.
- Include source references/limitations for key findings.
- Generate only after an explicit user action and visible notice.
- Keep conversation history scoped to the active case.
- Validate response structure and reject changes to established case facts/claimant role.

## 11. Compatibility and migration

For every schema or contract update:

1. Identify old version(s).
2. Write a deterministic migration.
3. Preserve raw evidence and provenance.
4. Create a backup before destructive transformation.
5. Test migration on copies of representative cases.
6. Verify export/import round-trip.
7. Document rollback and downgrade limitations.

Never silently reinterpret a legacy email role or billing record.
