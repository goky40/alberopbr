# RSI Access and Data Handling Review (v1.3.0)

**Date:** `2026-11-29`  
**Scope:** Customer identity, persistent central D1 schema (`RSI-CASE-2.2`), full unmasked email & payer-email handling, operator dashboard access control, retention policy, and local ZIP handling.

---

## 1. Access Control & Data Boundaries (No Artificial "Sensitive Cases" Tiers)

- **Case Model Principle:** RSI contains **no** `"Sensitive Cases"`, `"Sensitive Data Cases"`, or similar secondary case tier labels. Cases are classified solely by **objective (`1–6`)**, **claimant relationship (`8` controlled values)**, **evidence-based ownership assessment (`NOT_ASSESSED`, `USER_REPORTED`, `EVIDENCE_SUPPORTS_CLAIM`, `CONFLICTING_EVIDENCE`, `INSUFFICIENT_EVIDENCE`)**, and **lifecycle status**.
- **Customer Isolation:** Every customer-owned record in D1 (`rsi_cases`, `case_emails`, `billing_records`, `case_evidence`, `case_events`, `analysis_runs`, `portal_attempts`, `support_tickets`, `ai_conversations`) carries `user_id` derived strictly server-side from verified HMAC-SHA256 session tokens (`requireCustomerAuth`). Client-supplied `user_id`, `role`, or `is_admin` values are ignored/rejected.
- **No Cross-Customer Merging:** Repeated normalized Roblox usernames (`roblox_accounts`) update aggregate `submission_count` and `distinct_customer_count` only. Customer A's cases, emails, receipts, tickets, and AI chats are never visible to Customer B.
- **Operator Access:** Operator routes (`/api/admin/account-index`, `/api/admin/cases/:caseId`, `/api/admin/audit-log`) authenticate separately via server-configured secret `RSI_ADMIN_KEY` (`requireOperatorAuth` fails closed when unconfigured) and record an `admin_audit_log` row containing `audit_id`, `admin_actor`, `action`, `target_record_id`, `result`, and `created_at` without duplicating raw emails or case bodies into routine logs.

---

## 2. Full Unmasked Email & Prohibited Credential Separation

- **Unmasked Storage & Display:** Full `email_address` and `payer_email` values are persisted verbatim and displayed without `***` masking across the owning customer's Email Register, Billing Forensics, AI pre-send preview (`#aiPreSendNotice`), and the Operator Dashboard. Role (`FIRST_ADDED`, `CREATION_EMAIL`, `FIRST_PAYMENT_BILLING`, `LATER_BILLING`, etc.), verification status, disabled status, control status, source, and timestamp remain strictly separate fields.
- **Prohibited Credentials Rejected:** `scanProhibitedSecrets` in `worker_api_v13.js` and `RsiPrivacyManager` reject/redact Roblox passwords, OTPs, backup codes, authenticator secrets, `.ROBLOSECURITY` cookies, tokens, private keys, CVV, and full card numbers.
- **Local ZIP Processing:** `access-results.zip` archives are parsed locally in browser memory with decompression limits (`64 MB` file, `128 MB` uncompressed, `250` entries). Original ZIP binaries are never uploaded to Cloudflare by default.

---

## 3. Data Notice, Retention & Deletion

- Before saving to the central database, `uiSaveCaseToCloud` presents `RSI-DATA-NOTICE-1.0`, clearly disclosing that structured records (including complete email and payer-email values) will be stored for the customer and authorized operator with a default **365-day** retention policy (`retention_policy_days`), and that the original ZIP binary stays local.
- Deletion (`DELETE /api/cases/:caseId`) cascades via foreign keys (`ON DELETE CASCADE`) to owned child records and triggers recalculation of `roblox_accounts` (`submission_count` and `distinct_customer_count`).
