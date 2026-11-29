# ADR-0003 — Persistent RSI Customer Profiles and Central Case Database

**Status:** Accepted for implementation planning in RSI v1.3.0  
**Date:** 29 November 2026

## Context

The previous v1.2.1 plan treated IndexedDB as the long-term case store and deferred cloud user accounts/server case storage. The product requirement is now that returning customers can sign in and have RSI remember their previous profile and case information, including full email and payer/billing email values. The operator also needs to recognize repeated Roblox usernames and see recurrence counts and associated email roles/addresses.

## Decision

- Add verified RSI customer authentication and an authenticated central relational database.
- Prefer Cloudflare D1 through the existing `alberopbr` Worker after account/resource verification and staging tests.
- Use the Worker as the API authorization boundary.
- Keep IndexedDB as a local cache/offline queue, not the sole durable store.
- Parse ZIP/CSV in the browser and persist structured extracted records when the customer chooses to save the case. Do not store the original ZIP binary by default.
- Store and display full email and payer-email values without masking for the owning customer and authorized operator.
- Keep same-username cases from different customers separate; only recurrence aggregates may be shared with the operator.
- Separate the user's claimant relationship from the evidence-based ownership assessment.

## Consequences

- The current `wrangler.jsonc` has no D1 binding; a new binding and separate staging/production databases are required if D1 is selected.
- Authentication, authorization, retention, correction/deletion, migration, backup/restore, and API isolation become release blockers.
- The operator dashboard must use separate admin authorization and audit records.
- Existing local cases require a user-confirmed migration/link process after sign-in.

## References

- `RSI_MASTER_PROJECT_PLAN_v1.3.0.md`
- `RSI_ACCOUNT_DATABASE_AND_ACCESS_MODEL_v1.0.md`
- `RSI_DATA_MODEL_AND_MODULE_CONTRACTS_v1.3.0.md`
