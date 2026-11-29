# RSI AI RULES UPDATED (Canonical Specification v1.3.0)

Authoritative constant: `RSI_CANONICAL_RULES_V130` in `worker.js`.

## Summary of Canonical Rules Implemented
1. **Claimant vs Objective Independence (4.1):** Never infer `CREATOR_OR_FIRST_OWNER` from selecting recovery objectives; unknown role remains `UNKNOWN`.
2. **Email Role Separation & Zero Masking (3.2):** Strictly separate `CREATION_EMAIL`, `FIRST_ADDED`, `FIRST_VERIFIED_EMAIL`, `CURRENT`, `HISTORICAL`, `FIRST_PAYMENT_BILLING`, `LATER_BILLING`, `RECOVERY`, `SUPPORT_CONTACT`, and `UNKNOWN`. Display full emails to owning customers and authorized operators without `***` masking.
3. **Account Trading Restriction vs Legitimate Purchases (4.2):** Never volunteer buying/selling/trading accounts in outbound Roblox Support messages; legitimate Robux, Premium, and membership receipts remain valid purchase evidence.
4. **`SELLER_RECLAIMED_ACCOUNT_AFTER_TRANSFER` & Refund Track (4.3, 4.4):** Treat pulled-back buyer separately from original creator; keep financial refund/chargeback routes separate from account recovery without guaranteeing refunds.
5. **Evidence Conflict Precedence & Trust Windows (4.5, 4.6, 4.7):** Rank conflicts by Device history (`30-day` window) -> IP/Network history (`15-day` window) -> Export MACs (`data-file-15` only) -> Email history -> Billing history. Never conflate `FIRST_VERIFIED_EMAIL` and `FIRST_PAYMENT_EMAIL`.
6. **Recovery Portal Stages & Support Prerequisites (4.8, 4.9):** Model OTP -> Billing email -> `Try different one` (requests first/original billing email) -> Backup Code. OTP without Backup Code = blocked recovery. Require OTP-capable contact method before advising Support tickets; halt route if unknown original billing email is required.
7. **Internal Transfer Expectation & Privacy/Deletion Separation (4.10, 4.11, 4.12):** Keep seller's obligation to deliver `FIRST_VERIFIED_EMAIL` internal; separate access recovery, data export, and deletion.
8. **Inbound Roblox Email Analysis & HITL Reply Gate (4.13):** `classifyInboundRobloxEmail()` + `analyze_inbound_email` + `/api/oauth/gmail/approve-reply` strip secrets, translate/explain in Arabic, classify support response, cross-check case emails/tickets, and block outbound draft generation unless `explicit_user_approval === true` (`auto_sent: false`).
