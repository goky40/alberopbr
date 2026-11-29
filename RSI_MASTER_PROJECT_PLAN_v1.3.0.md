# RSI Master Project Plan v1.3.0

**Project:** Alber OPBR × Roblox Support Intelligence (RSI)  
**Repository:** `goky40/alberopbr`  
**Live site:** https://goky40.github.io/alberopbr/  
**Development branch:** `feat/rsi-case-dashboard-ui`  
**Cloudflare Worker:** `alberopbr`  
**Cloudflare production deployments:** https://dash.cloudflare.com/c170d43b7bc592f6703d529a0c2ec902/workers/services/view/alberopbr/production/deployments  
**Plan version:** 1.3.0  
**Planning baseline:** 29 November 2026  
**Status:** Master roadmap; implementation status must be verified against source and tests. v1.3.0 adds authenticated customer profiles, central persistent case storage, full unmasked email visibility, operator recurrence metrics, and claimant/ownership separation.

---

## 1. Vision and product definition

RSI is one integrated, evidence-led workspace for inspecting Roblox account data exports, organizing account-support cases, reconstructing timelines, evaluating evidence and conflicts, and preparing accurate support communications.

The product is not a collection of unrelated forms or a generic dashboard. The intended user journey is:

`ONE GATEWAY → WORKSPACE → CASE MANAGER → OBJECTIVE-SPECIFIC CASE → RSI ANALYSIS → ACTION / SUPPORT → CASE HISTORY`

The product must make these things clear at all times:

- Which workspace is open.
- Which case and Roblox username are active.
- What the user's relationship to the account is.
- What is known, what was extracted, what was entered by the user, and what remains unknown.
- Which workflow stage is complete and why the next stage is or is not available.
- Which evidence supports each finding.

### Product principles

1. **Evidence before conclusions.** Every finding must point to a source or be explicitly marked as a user statement or inference.
2. **No invented certainty.** Missing export data is not proof that an event never happened. An anomaly is not proof of theft. Payment is not automatically proof of original creation.
3. **Persistent account-linked records.** Structured case information is stored in the central RSI database under the authenticated customer profile so the customer can return and continue. ZIP parsing remains in the browser by default; parsed records are saved to the database after clear notice and the customer's save action. The original ZIP binary is not retained by default.
4. **Strict case isolation.** Switching cases changes the entire active context, including the AI context.
5. **Progressive disclosure.** Users see only the current step and the tools relevant to their selected objective.
6. **Preserve working behavior.** Existing parsers, engines, provider integrations, and data must not be duplicated or discarded without evidence and a migration plan.
7. **Reproducible releases.** Source, build, obfuscation, tests, and deployment must be repeatable and documented.
8. **Full email visibility.** The app does not mask or star-hide Roblox email addresses or payer/billing email addresses in the customer's own case view or the authorized operator view.
9. **Return continuity.** A verified customer identity reconnects to that customer's previous profile and cases. A Roblox username alone is not a customer identity and must not grant access to another person's case.

---

## 2. Current baseline and known constraints

The public repository inspection indicates the following baseline. These facts must be rechecked against the local workspace at every major release. These observations are not a substitute for re-inspecting the local Antigravity workspace before implementation.

| Area | Observed baseline | Required action |
|---|---|---|
| Frontend | Static client-side SPA using HTML, vanilla JavaScript, Tailwind CDN, and inline `<style>` rules in `index.html` | Preserve legacy styling during migration; establish modular CSS source files and a separately built production stylesheet |
| Public entry | Root `index.html` | Keep as the deployment entry point unless GitHub Pages configuration proves otherwise |
| Public JS | `core.min.js` | Continue publishing an obfuscated production bundle |
| Private source | Previous reports refer to `private/ai/home/core.js` and module files, but these were not visible in the public repository tree | Verify whether local source exists; establish a safe, backed-up source-of-truth location |
| ZIP/CSV | `JSZip`, `PapaParse`, and `pako` are referenced in the frontend | Verify actual parser code, file mapping, error handling, and limits |
| Backend | `worker.js` Cloudflare Worker | Preserve existing service and contracts |
| Worker config | `wrangler.jsonc` declares Worker `alberopbr`, `AI` binding, `ALBER_CACHE` KV binding, compatibility date `2026-11-19` | Compare repository config with live Cloudflare production settings |
| AI | Existing Worker-mediated Gemini integration and Cloudflare Workers AI fallback are described in current code/report material | Keep provider behavior and API contract unless a separately tested requirement exists |
| Storage | Reports describe IndexedDB `RSI_DB_v1`; the checked-in Worker configuration currently declares AI and KV, but no D1 database binding was observed | Verify local implementation and live Cloudflare resources. Add a persistent relational case database (Cloudflare D1 is the preferred first candidate) and bind it to the existing Worker after staging tests |
| Case schema | Existing cases use `RSI-CASE-2.1` | Migrate deterministically to target `RSI-CASE-2.2`; preserve old records and evidence |
| AI context | Reports refer to `RSI-AI-CONTEXT-1.1` | Keep versioned, sanitized, case-scoped handoff |
| Obfuscation | Existing reports document `javascript-obfuscator` and `core.min.js` | Maintain source → bundle → obfuscation → production pipeline |
| Reports | Phase 1, Phase 2, test, and implementation-map reports exist in repository | Treat as claims to validate, not proof that code is currently present or passing |

### Known discrepancies to resolve in Phase 0

- Previous reports state that Phase 1 and Phase 2 are complete, but the public repository does not expose all referenced private source files. The local project may contain them; inspect before rebuilding anything.
- The deployed page and source have shown inconsistent version labels and cache-busting values. Establish one authoritative version source.
- Product and legacy prompt text contains claims about MAC access, device matching, fixed trust windows, ownership, age transitions, and account recovery that must be evidence-reviewed before they become deterministic conclusions.
- Earlier documentation conflicts with the current product decision on email display and storage. v1.3.0 is authoritative: show complete email addresses without masking; persist structured case records centrally under authenticated customer profiles; prevent other customers from accessing those records.
- The current `worker.js` is part of the production service. Do not replace it or deploy changes merely because the UI is redesigned.
- The documented private source directory is ignored by Git and was not visible in the public repository. A durable, backed-up canonical source location and reproducible build path must be established before changing core business logic.

---

## 3. Target system architecture

### 3.1 High-level layers

```text
Presentation Layer
  ├─ HTML document structure and semantic components
  ├─ CSS Design System (tokens, typography, themes, layout, components, responsive, RTL/LTR)
  ├─ Gateway
  ├─ Workspace / Case Manager
  ├─ Objective-specific navigation
  ├─ RSI Analysis Dashboard
  └─ Support / AI interfaces

Styling Delivery Layer
  ├─ Canonical CSS source modules
  ├─ CSS build/validation
  ├─ Minified production stylesheet (assets/css/rsi.min.css)
  └─ Versioned stylesheet reference in index.html

Application Orchestration Layer
  ├─ Journey / State Machine
  ├─ Active Case Context
  ├─ Objective Router
  ├─ Case Manager
  └─ Workflow / Permission Guards

Domain Engines
  ├─ Intake & Claimant Classification
  ├─ Export Ingestion / Parser
  ├─ Email Role Engine
  ├─ Billing & Receipt Engine
  ├─ Device / Session / Network Engine
  ├─ Age History Engine (evidence-gated)
  ├─ Timeline Engine
  ├─ Evidence & Conflict Engine
  ├─ Recovery Portal Tracker
  ├─ Moderation / Appeals
  ├─ TEMP / Support Communications
  └─ AI Context / Output Validator

Persistence & Customer Data Layer
  ├─ Authenticated customer identity
  ├─ Central relational case database (preferred: Cloudflare D1 via Worker binding)
  ├─ Customer-owned profiles and cases
  ├─ Roblox account index for recurrence counts (no cross-customer case disclosure)
  ├─ Full email and payer-email records with source/role/status
  ├─ Local IndexedDB cache/offline queue
  ├─ Versioned database migrations and backups
  └─ Customer export, correction, and deletion controls

Access and External Integration Layer
  └─ Existing Cloudflare Worker
       ├─ Authenticated customer API
       ├─ Restricted operator/admin API
       ├─ D1 database binding for persistent structured records
       ├─ Existing Gemini provider
       ├─ Existing Cloudflare Workers AI fallback
       ├─ Existing network-information endpoint(s)
       └─ Existing KV behavior for cache/temporary service data only
```

### 3.2 Architectural boundaries

- Engines process data and return structured results. They must not depend on page layout or directly manipulate UI elements.
- The UI displays engine outputs; it must not recalculate forensic findings independently.
- The case context is the only supported source of data for the currently active case.
- Every engine finding references evidence IDs or explicitly says that it is user-reported, inferred, or unknown.
- The current Worker is not yet documented as a persistent case database. v1.3.0 changes the target architecture: the Worker becomes the authenticated API layer for a central relational case database. Do not use the existing KV cache as the primary relational case store. Keep original ZIP binaries local by default; save their structured parsed records to the database after the customer chooses to save the case.
- The existing AI provider route remains a backend integration; the frontend must never contain provider secrets.
- HTML defines structure and semantics; CSS owns presentation; JavaScript owns state and behavior. Do not mix all three responsibilities into one growing `index.html` file.

### 3.3 CSS design system and stylesheet architecture

CSS is a first-class project layer, not an optional decoration and not a JavaScript subtask. The v1.0 plan did not define this layer explicitly; v1.1 establishes it.

Observed baseline: the public `index.html` contains inline `<style>` rules and Tailwind utility classes loaded through the Tailwind CDN. Keep existing styling functional during migration. Do not remove Tailwind or old inline rules until equivalent replacement styling has been migrated and visually/regression tested.

Canonical source architecture (adapt exact paths after inspecting the real local workspace; do not create duplicate style sources):

```text
styles/
  tokens.css             # color, typography, spacing, radius, elevation, z-index
  reset.css              # predictable box sizing and browser normalization
  base.css               # body, headings, links, focus defaults, common primitives
  layout.css             # app shell, header, sidebar, content grid, panels
  components.css         # buttons, cards, fields, tables, tabs, badges, dialogs, toasts
  gateway.css            # gateway and guided intake
  workspace.css          # workspace, case list, case switcher, case navigation
  dashboard.css          # analysis dashboard, evidence ledger, timeline, findings
  rtl.css                # Arabic RTL-specific logical layout behavior
  responsive.css         # tablet/mobile breakpoints and overflow protection
  accessibility.css      # focus visibility, contrast adjustments, reduced motion
```

Recommended source namespace: `.rsi-*` for new RSI UI classes to avoid collisions with legacy styles and Tailwind classes. Use CSS custom properties for tokens. Prefer logical properties (`margin-inline`, `padding-inline`, `inset-inline`, `border-inline`) to support RTL/LTR without duplicating whole stylesheets.

Design-system requirements:

- Define semantic tokens for surface/background, text, muted text, border, primary accent, success, warning, danger, spacing, radii, shadows, typography, and layering.
- Define shared states for hover, focus-visible, active, selected, disabled, loading, empty, error, and success.
- Keep component styles reusable; avoid per-page one-off values when a shared token/component exists.
- Use semantic HTML and class-based styling. Avoid using inline style attributes for normal layout/appearance; reserve them for genuinely dynamic values that cannot be represented by classes or CSS variables.
- Keep all user data out of CSS selectors, generated class names, and style text.
- Do not use CSS to simulate unavailable data or hide broken features.
- Respect `prefers-reduced-motion`; animation must never be required to understand state.
- Ensure focus rings, keyboard navigation, contrast, readable line length, and touch target sizing.
- Test Arabic RTL and Latin LTR at each supported viewport.

Production stylesheet:

- Build a single versioned production file at `assets/css/rsi.min.css` (or an existing repository-consistent path selected after audit).
- The stylesheet must be generated from canonical CSS source files, not hand-edited production output.
- Minify CSS for delivery; do not obfuscate CSS as if it were JavaScript.
- Do not include source maps in public output unless deliberately approved.
- Link it from `index.html` using a cache-busting version query.
- Keep JavaScript bundling/obfuscation and CSS compilation/minification as separate build steps.
- Verify the production page loads the exact tested stylesheet and has no missing asset requests.

Tailwind migration policy:

- Existing Tailwind CDN utility usage may remain temporarily while legacy sections are migrated.
- New UI components should use the RSI CSS design system and `.rsi-*` namespace rather than increasing dependency on CDN runtime utilities.
- Remove Tailwind CDN only after an audit proves no required UI depends on its classes and the equivalent compiled CSS has passed visual and regression testing.
- Remove old inline `<style>` rules only after each rule has a verified replacement and no legacy view regresses.

Deliverable: `RSI_UI_DESIGN_SYSTEM_AND_CSS_ARCHITECTURE_v1.2.0.md`, plus source stylesheets and the generated production CSS bundle.

---

## 3.4 Source-of-truth and recoverability policy

A production obfuscated bundle is not a maintainable source repository. Before substantial changes, establish exactly where the readable JavaScript source, CSS source, tests, build scripts, and dependency lockfiles live.

- The public GitHub Pages repository may contain HTML, CSS source, generated CSS, and generated obfuscated JavaScript, but must not contain authentication secrets, database contents, private exports, or customer case records.
- Do not assume files under `private/` are tracked. Inspect `.gitignore`, Git status, and the actual remote tree.
- Keep canonical readable application source in a durable owner-controlled private location (for example, an existing private repository or a backed-up local source workspace). Do not create/publish a new private repository without checking the user's available GitHub authorization and destination.
- If canonical source is available only locally and is Git-ignored, create a versioned backup before editing and verify it can be restored. Record its checksum and location in the source/build map without exposing secrets.
- If readable source cannot be recovered, do not destructively reverse-engineer or overwrite `core.min.js`. Preserve the existing obfuscated core and implement only safely separable additive modules until a canonical source is restored.
- Every release must identify the exact source revision, build tool versions, dependency lockfile, build command, output hashes, and test results.

## 4. Canonical case and evidence model

The existing legacy schema is `RSI-CASE-2.1`. The target schema for authenticated persistent customer ownership is `RSI-CASE-2.2`, with a deterministic migration from 2.1. Do not silently rewrite existing cases.

### 4.1 Customer profile and workspace

A customer profile is the durable identity used to reconnect the same person to their previous RSI history.

- `user_id`: stable internal identifier.
- `auth_subject`: immutable identifier from the verified authentication provider.
- `verified_email`: the customer's verified RSI sign-in address, if the selected provider supplies it.
- `created_at`, `last_login_at`, `last_seen_at`, `visit_count`.
- `account_status` and explicit consent/notice version.

A device workspace remains a local convenience/cache scope, not the identity of the customer:

- `workspace_id`: random opaque identifier only.
- `user_id`: associated authenticated owner.
- `created_at`, `last_opened_at`, `schema_version`.
- Local preferences and offline-sync metadata.

A cookie/session must not contain username, Roblox email, payer email, ticket number, case content, or receipt data. Use the authentication provider's secure session mechanism and verify it server-side.

### 4.2 Roblox account index

Create a central index for normalized Roblox usernames to calculate recurrence:

- `roblox_account_id`.
- `normalized_username` and display-preserved username.
- `first_seen_at`, `last_seen_at`.
- `submission_count` (number of RSI case submissions for this username).
- `distinct_customer_count` (number of distinct RSI customer profiles submitting this username).

This index is for operator recurrence awareness and cross-case matching only. It must not expose one customer's case records, email addresses, receipts, or support history to another customer.

### 4.3 Case

Each case is owned by an authenticated RSI customer and contains logically separated records:

- `case_id`, `user_id`, `roblox_account_id`, `schema_version`.
- Account: username and optional display name.
- Objective: one canonical objective value.
- Claimant relationship: original creator/first owner, current holder, prospective buyer, purchaser who lost access, payer/parent, representative, other, or unknown.
- Ownership assessment: not assessed, user-reported, evidence supports claim, conflicting evidence, or insufficient evidence.
- File state and intake answers.
- Workflow stage and case status as separate fields.
- References to complete email records, billing records, evidence, parsed records, timeline, analysis runs, support items, and AI conversation.
- `created_at`, `updated_at`, `last_activity_at`, `archived_at`.

Do not make `case_status` a substitute for the current wizard stage. Status describes the case; stage describes the user's current workflow position. A username or a user's own claim must never by itself establish original ownership.

### 4.4 Evidence record

Every source-backed item should retain:

- Stable `evidence_id`.
- `case_id`.
- Source archive/file name and source record/row reference.
- Original source timestamp and timezone/offset where available.
- Original extracted value (immutable).
- Normalized value (separate field).
- Classification: `EXTRACTED`, `USER_REPORTED`, `USER_CORRECTED`, `INFERRED`, `UNKNOWN`.
- Related engine and engine version.
- Confidence/uncertainty label with explanation, not a fabricated percentage.
- Related event/finding IDs.

Manual corrections must append an edit-history item and must never overwrite original extracted evidence.

### 4.5 Email records

Keep role, verification, control, and portal result as independent attributes.

Canonical role vocabulary:

- `FIRST_ADDED`
- `CREATION_EMAIL`
- `HISTORICAL`
- `CURRENT`
- `FIRST_PAYMENT_BILLING`
- `LATER_BILLING`
- `RECOVERY`
- `SUPPORT_CONTACT`
- `UNKNOWN`

Also preserve raw timestamps and source references. If legacy code uses names such as `FIRST_EMAIL_ADDED`, `FIRST_VERIFIED_EMAIL`, or `CURRENT_ACTIVE_VERIFIED`, map them explicitly as separate legacy/derived attributes where appropriate. Do not silently equate different concepts.

Suggested separate attributes:

- `verification_status`
- `disabled_status`
- `control_status`
- `portal_outcome`
- `role_assignments[]`

A seller's claim to control an inbox is a claim/status, not proof of account creation or a new email role.

### 4.6 Other record types

Maintain separate structures for:

- `PaymentRecord`: provider, transaction date, receipt reference, payer email when actually present, first/later classification, source evidence ID.
- `SessionRecord`: timestamp, platform, browser/user-agent if present, IP if present, source evidence ID.
- `SecurityEvent`: event type, timestamp, outcome, method, source evidence ID.
- `AgeEvent`: observed DOB/age transition data only when actually represented in source data; missing records remain missing.
- `PortalAttempt`: date/time, method requested, method completed, visible error/outcome, source (`USER_REPORTED` unless directly imported from a source), and result.
- `SupportTicket` / `SupportMessage`: ticket number, channel, date, sender/agent label, exact message or user-approved summary, stage, outcome.
- `AnalysisRun`: engine versions, run timestamp, dataset version, findings, warnings, failures.
- `AIConversation`: case-scoped turns and handoff metadata, separate from other cases.

---

## 5. User journey and state machine

### 5.1 Gateway questions

Question 1: **هل معك ملف بيانات الحساب؟ مثل access-results.zip؟**

- `YES_AVAILABLE`
- `NO_NOT_AVAILABLE`
- `WAITING_FOR_FILE`
- `NOT_SURE_WHAT_FILE_IS`

Question 2: **إيه الهدف من استخدام النظام؟**

- `SUPPORT_GUIDANCE`
- `PRE_PURCHASE_SECURITY_SCREENING`
- `OWNER_SECURITY_ASSESSMENT`
- `CURRENT_HOLDER_ACCOUNT_ISSUE`
- `ACQUIRED_ACCOUNT_ACCESS_LOST`
- `GENERAL_REVIEW`

Then collect username, optional display name, claimant role, and only the extra fields needed by that objective.

### 5.2 Workflow states

Use explicit gates rather than relying on hidden buttons alone. A suggested stage model is:

1. `GATEWAY`
2. `ACCOUNT_IDENTIFICATION`
3. `CLAIMANT_AND_OBJECTIVE_DETAILS`
4. `EVIDENCE_INTAKE`
5. `PARSING`
6. `ANALYSIS_READY`
7. `ANALYSIS_RUNNING`
8. `ANALYSIS_RESULTS`
9. `ACTION_AND_SUPPORT`
10. `FOLLOW_UP`

Case lifecycle status can independently be:

- `DRAFT`
- `WAITING_FOR_EXPORT`
- `IN_PROGRESS`
- `READY_FOR_ANALYSIS`
- `ANALYZED`
- `WAITING_FOR_SUPPORT`
- `ACTION_REQUIRED`
- `RESOLVED`
- `ARCHIVED`

Do not make these values a rigid one-way pipeline. A user may return to earlier stages, save a draft, or use an alternative evidence path. Every transition must validate its own prerequisites.

### 5.3 Navigation invariants

- Back navigation is allowed and preserves data.
- Forward navigation checks prerequisites in application logic.
- A prior answer change recalculates dependent requirements and clearly marks any now-invalid downstream results as needing review.
- Save draft is available at every stage.
- Switching cases flushes pending writes and completely rehydrates the selected case.
- A case cannot inherit another case's current stage, analysis, messages, or selected module.

---

## 6. Project roadmap and delivery phases

Phases are dependency ordered. Their implementation status must be determined by source inspection and tests. If an engine already exists and passes tests, reuse it and move to integration; do not rebuild it just because the roadmap lists it.

### Phase 0 — Baseline, source recovery, and truth audit

**Goal:** Establish the real, reproducible starting point.

Work:
- Verify branch and clean baseline commit.
- Locate unminified source and build scripts. Verify that canonical readable source, CSS sources, tests, and build scripts have a durable owner-controlled backup; public generated bundles alone are not sufficient.
- Verify which previous Phase 1/2 claims exist in executable code.
- Inventory every visible control, function, parser, engine, storage key, and external endpoint.
- Compare published `index.html`, `core.min.js`, local source, `worker.js`, and `wrangler.jsonc`.
- Reconcile version numbers and cache-busting.
- Identify all private/ignored source files and how they are backed up.
- Check browser console, network failures, and current production flows.

Deliverables:
- `RSI_BASELINE_AUDIT.md`
- `RSI_EXISTING_FUNCTIONALITY_MATRIX.md`
- `RSI_SOURCE_AND_BUILD_MAP.md`

Exit criteria:
- One known-good rollback point.
- A source-of-truth location identified and restorable from backup.
- A reproducible dependency/build toolchain is pinned and recorded.
- No module is labelled complete without code/test evidence.
- Build and obfuscation are reproducible before UI migration starts.

### Phase 1 — Customer identity, persistent database, and multi-case foundation

**Goal:** Ensure the system recognizes a returning RSI customer and restores their own cases across visits/devices without exposing another customer's records.

Work:
- Verify current local storage and any existing identity provider.
- Select and implement a verified customer authentication mechanism. Prefer a trusted provider; do not build a weak password system or trust a client-supplied `user_id`/role.
- Use Cloudflare D1 as the preferred relational database candidate connected through the existing Worker, subject to account availability and staging validation. The current checked-in Worker config has no D1 binding; add a new `RSI_DB` binding only after creating and testing separate staging and production databases.
- Keep `ALBER_CACHE` for cache/temporary service needs; do not use KV as the authoritative relational case store.
- Add SQL migration files and schema versioning.
- Create customer profiles, account index, cases, emails, billing, evidence, timeline, support, activity counts, and admin audit records.
- Persist full, unmasked email addresses and payer/billing email addresses.
- Keep ZIP parsing in the browser. Save structured extracted records and case information to the server after the customer chooses to save; do not store the original ZIP binary by default.
- Keep IndexedDB as a local cache/offline queue, not the only source of truth.
- Migrate compatible existing local cases into the authenticated customer account only after the user signs in and confirms the import/link.
- Implement CRUD, archive, restore, deletion, export, and import.
- Enforce customer ownership and operator roles in the Worker/API, not only in the UI.
- Test two customers submitting the same Roblox username: recurrence counters may be shared in the admin index, but their case records must remain separate.

Deliverables:
- `RSI_ACCOUNT_DATABASE_AND_ACCESS_MODEL_v1.0.md`
- SQL migrations and staging database setup.
- `RSI_STORAGE_AND_CASE_SCHEMA.md`
- `PHASE_1_FOUNDATION_REPORT.md`
- Authentication, migration, access-control, recurrence, and isolation tests.

Exit criteria:
- A customer signs out/in and retrieves their own prior cases.
- The same customer can return on another device and retrieve the same server-backed cases.
- Another customer cannot read or modify those cases.
- Operator access is separately authenticated and audited.
- Full email and payer email values are stored and displayed without masking to authorized viewers.
- Database backup/restore and export/import round-trip pass.
- No production database is enabled until authentication, access rules, notice, retention, and deletion behavior pass tests.

### Phase 2 — UX architecture and Single Gateway

**Goal:** Replace the scattered experience with guided intake and clear navigation.

Work:
- Build the single gateway.
- Implement progressive disclosure and state guards.
- Build a clean workspace and case switcher.
- Build objective-specific navigation.
- Create distinct layouts for the six objectives.
- Move advanced controls out of the initial experience.
- Remove duplicated visible forms only after their functions are migrated and tested.
- Implement mobile, tablet, desktop, RTL/LTR, keyboard, and reduced-motion behavior.
- Build the CSS design system from semantic tokens and reusable components.
- Move new Gateway/workspace/dashboard styling into modular CSS source files.
- Migrate legacy inline styling and Tailwind usage incrementally, with parity checks before removing old rules.
- Generate a versioned production stylesheet independently of the JavaScript bundle.

Deliverables:
- Gateway and navigation implementation.
- `RSI_UI_DESIGN_SYSTEM_AND_CSS_ARCHITECTURE_v1.2.0.md`
- Canonical modular CSS source files.
- `assets/css/rsi.min.css` (or documented equivalent production stylesheet).
- `PHASE_2_UX_IMPLEMENTATION_REPORT.md`
- UX, visual, responsive, and browser test results.

Exit criteria:
- Each objective changes the actual tools/navigation.
- No premature stage access.
- No duplicate forms or overlapping panels.
- Responsive and language checks pass.
- New UI presentation is driven by the modular CSS design system.
- Production HTML loads the correct generated stylesheet.
- No missing CSS assets, major layout shifts, or legacy-style regressions.

### Phase 3 — Export ingestion and forensic normalization

**Goal:** Make file analysis consistent, traceable, and safe.

Work:
- Reuse the existing ZIP and CSV parser if verified.
- Validate file type, archive structure, duplicate entries, file counts, uncompressed size, and malformed CSV.
- Add decompression/resource limits to reduce ZIP-bomb and memory-exhaustion risk.
- Preserve original file/record provenance.
- Normalize timestamps without destroying original values or offsets.
- Preserve unknown columns and raw records where reasonable.
- Separate parse errors from records that are simply absent.
- Support partial parsing with clear warnings.
- Keep the original ZIP local; do not upload it to the Worker.

Deliverables:
- `RSI_EXPORT_FORMAT_MAP.md`
- Parser/normalization tests.
- File-integrity and parsing diagnostics.

Exit criteria:
- Known sample exports parse deterministically.
- Malformed/large files fail safely with useful diagnostics.
- Every normalized record can be traced to its source.

### Phase 4 — Forensic domain engines

**Goal:** Produce verifiable findings from normalized evidence.

Engines and responsibilities:

1. **Email Role Engine:** role, verification, disabled, control, and portal outcomes remain separate.
2. **Billing Engine:** first recorded payment remains distinct from later billing; unknown payer stays unknown.
3. **Device/Session/Network Engine:** only analyzes fields present in the export; IP/device anomalies are indicators, not proof.
4. **Age History Engine:** only reports transitions supported by source records; possible policy behavior must be labelled as a hypothesis unless validated by reliable documentation.
5. **Timeline Engine:** merges events while preserving source timestamp/timezone.
6. **Evidence/Conflict Engine:** links findings, conflicts, gaps, and provenance.
7. **Moderation Engine:** distinguishes moderation decisions from security locks only when source evidence supports the distinction.

Each engine returns a structured result with:

- `engine_id`
- `engine_version`
- `run_id`
- `status`
- `findings[]`
- `evidence_refs[]`
- `limitations[]`
- `warnings[]`
- `errors[]`

Deliverables:
- `RSI_ENGINE_CONTRACTS.md`
- Unit tests and golden fixtures for each engine.

Exit criteria:
- Same input produces reproducible findings.
- Findings link to evidence.
- Unknown/missing/untested states are preserved.
- No hard-coded unsupported conclusions.

### Phase 5 — RSI Analysis Dashboard

**Goal:** Turn engine results into a clear case-specific investigation workspace.

Dashboard areas:

- Case summary and analysis state.
- Export/parser status.
- Email role register.
- Billing/receipt forensics.
- Security/authentication history.
- Device/session/network findings.
- Age history when supported.
- Chronological timeline.
- Evidence ledger.
- Conflicts, gaps, and hypotheses.
- Recovery/Support workstream.
- Objective-specific next action.

Behavior:
- Every finding opens its supporting evidence.
- Filters and search are case-scoped.
- Empty states say analysis has not run or data was not found.
- No fake sample metrics or fabricated scores.
- Details are collapsed by default when they would otherwise overwhelm the user.

Deliverables:
- `PHASE_5_ANALYSIS_DASHBOARD_REPORT.md`
- UI-to-engine integration tests.

Exit criteria:
- Dashboard values derive from real engine outputs.
- Each finding has provenance or an explicit source limitation.
- Objective routing is verified.

### Phase 6 — Recovery, moderation, billing, and communications workflows

**Goal:** Make RSI useful after analysis, not merely a report viewer.

Work:
- Recovery Portal attempt log (user-entered observations remain labelled as user-reported).
- 2SV challenge records without claiming that a portal failure equals a Support rejection.
- Ticket register with exact ticket IDs, channels, messages, replies, dates, and outcomes.
- TEMP communication workflow with concise Stage 1 and detailed Stage 2 drafts.
- 650-character Stage 1 limit enforced in UI and tests, according to the project's practical requirement.
- Billing evidence packaging with first/later distinctions.
- Moderation appeal taxonomy and integration with CATA templates where the source is available.
- Explicit distinction between account owner, current holder, purchaser, payer, parent/guardian, and representative.

Deliverables:
- `RSI_SUPPORT_WORKFLOWS.md`
- Ticket/TEMP/CATA test suite.

Exit criteria:
- Every draft derives from the active case only.
- No invented ticket IDs or transaction details.
- User-reported claims remain separate from imported records.

### Phase 7 — AI context and assistant integration

**Goal:** Connect the existing assistant to the active case safely without rebuilding its provider infrastructure.

Work:
- Preserve existing Worker and provider contract.
- Preserve `RSI-AI-CONTEXT-1.1` or use explicit versioned migration.
- Generate context only from the active case.
- Exclude credentials, tokens, cookies, OTPs, backup codes, authenticator secrets, and full card data. Do not automatically mask email or payer-email values: include their exact values when the selected analysis needs them, show those exact fields in the AI payload preview, and transmit only after the customer explicitly confirms.
- Display a clear notice describing what case summary will be sent before sending.
- Opening the site, selecting a case, or merely opening the chat panel must not silently transmit case data.
- Explicit Analyze / Send action triggers the handoff.
- Keep AI conversation history case-scoped.
- Validate AI outputs against a structured output contract.
- Reject suggestions that change verified facts or claimant identity.
- Preserve the case when the provider fails or times out.
- Prevent duplicate questions for already-known facts.

Deliverables:
- `RSI_AI_CONTEXT_CONTRACT.md`
- AI sanitization, case-isolation, failure, and output-validation tests.

Exit criteria:
- No secret data in payloads.
- No cross-case context.
- Existing Gemini/Workers AI behavior remains functional.
- Handoff is explicit and observable.

### Phase 8 — Transfer, learning, maintenance, and diagnostics

**Goal:** Make the project maintainable and customer records portable with persistent account-linked database storage.

Work:
- Sanitized JSON export/import with schema validation.
- Case backup and restore, including clear treatment of file attachments.
- Integrity hash for exports if appropriate; do not treat a hash as proof of authenticity.
- Migration registry for every schema version.
- User-confirmed outcome tracking for learning; never promote an inference to a confirmed rule automatically.
- Version and compatibility diagnostics.
- Self-test for parser availability, IndexedDB, Worker connectivity, and AI service status.
- Changelog and migration notes.
- Optional future encrypted local backup only after a separate threat model and UX review.

Deliverables:
- `RSI_TRANSFER_AND_MAINTENANCE.md`
- Migration/round-trip/diagnostic tests.

Exit criteria:
- Cases survive export/import without losing provenance.
- Migrations are repeatable and tested.
- Learning records retain source and user confirmation state.

### Phase 9 — Security, performance, accessibility, and release engineering

**Goal:** Make the product reliable to ship and maintain.

Work:
- Threat model for local files, browser storage, AI handoff, Worker, XSS, dependency/CDN risk, and exports.
- Validate DOM rendering of all user-controlled values.
- Prevent ZIP path traversal if any archive member is materialized; avoid extracting to filesystem unnecessarily.
- Add safe CSV export handling for spreadsheet-formula injection.
- Add archive file/size limits and cancellation.
- Test IndexedDB quota and browser failure behavior.
- Performance checks on large exports and low-memory devices.
- Accessibility checks: keyboard, visible focus, contrast, semantic labels, screen-reader status, reduced motion.
- Reproducible CSS source → CSS validation/minification → production stylesheet build.
- Reproducible JavaScript source → bundle → obfuscation build.
- Verify HTML references the exact tested CSS and JavaScript artifacts.
- CI for tests and production artifact verification.
- Feature branch → review → production release checklist.

Deliverables:
- `RSI_ACCESS_AND_DATA_HANDLING_REVIEW.md`
- `RSI_RELEASE_CHECKLIST.md`
- Automated release workflow where compatible with current repository.

Exit criteria:
- All mandatory tests pass or are explicitly blocked with evidence.
- Final production JS is obfuscated.
- Production CSS is generated and minified from canonical CSS sources.
- Production HTML loads the exact tested CSS and JavaScript artifacts.
- Rollback is documented.

### Phase 10 — Future optional capabilities (not part of initial delivery)

These are backlog items, not permission to expand scope automatically:

- Optional encrypted backup file.
- Multi-device continuity through the authenticated central customer profile; optional portable JSON export/import remains available.
- More advanced side-by-side case comparison with explicit case selection and privacy warnings.
- Additional languages.
- Additional Roblox export format adapters.
- Offline/PWA support if it does not compromise updates or privacy.
- User-configurable evidence retention and deletion policies.
- Advanced report layouts and print/PDF export.
- Optional local AI provider integration with a clear provider selector.

Persistent customer accounts and server-side case storage are part of the v1.3.0 target architecture, not optional future backlog. Implement them through the account/database design in `RSI_ACCOUNT_DATABASE_AND_ACCESS_MODEL_v1.0.md`.

Do not add an extra category or tier for cases based on how private/important they are. Case organization remains based on objective, claimant relationship, workflow status, and evidence. The system stores ordinary case fields as defined in the data contracts.

---

## 7. Customer records, full email visibility, and access rules

These are the product decisions for all RSI cases. The terms below describe actual features and access rules; do not invent a separate case classification.

1. **Central persistent records.** The authenticated RSI customer profile is the key used to retrieve the same customer and their cases when they return. Store structured case records in the central relational database through the Worker API. IndexedDB is a local cache/offline queue, not the sole long-term database.
2. **Full email visibility.** Never star-mask, truncate, hash for display, or conceal email addresses in the customer's own case view or the authorized operator dashboard. Display the complete original email address and its role/status. Do the same for payer/billing emails. UI labels may distinguish `FIRST_ADDED`, `CREATION_EMAIL`, `CURRENT`, `FIRST_PAYMENT_BILLING`, `LATER_BILLING`, `RECOVERY`, `SUPPORT_CONTACT`, and `UNKNOWN`; never merge the address with its role.
3. **Customer access.** A customer sees the complete contents of cases belonging to their authenticated RSI profile. No customer can access another customer's case by guessing a Roblox username, case ID, or URL.
4. **Operator view.** The authenticated operator dashboard must show, without masking: Roblox username, account submission/recurrence count, customer visit count where relevant, full email addresses and roles, and payer/billing email addresses when present. The operator can open case details through a separately protected admin API. Record admin view/edit/export actions in an audit table.
5. **Account owner vs buyer.** Store the claimant's relationship to the Roblox account separately from the evidence-based ownership assessment. Values should distinguish original creator/first owner, current holder, prospective buyer, purchaser who lost access, payer/parent, representative, other, and unknown. An ownership assessment can be `NOT_ASSESSED`, `USER_REPORTED`, `EVIDENCE_SUPPORTS_CLAIM`, `CONFLICTING_EVIDENCE`, or `INSUFFICIENT_EVIDENCE`. Never declare a person the original owner from a username or self-description alone.
6. **Two different recurrence counters.** `customer_visit_count` counts authenticated customer visits/sessions; `account_submission_count` counts submitted RSI cases for a normalized Roblox username. Keep these separate and define when each increments. Do not call either a statistical rate unless an actual numerator/denominator is defined.
7. **No cross-customer case merging.** If the same Roblox username is submitted by more than one RSI customer, update the global recurrence index, but keep email records, payer emails, receipts, evidence, notes, tickets, and AI history in the submitting customer's case. Other customers must not see those records. The operator may see the recurrence summary and authorized case records.
8. **ZIP/CSV handling.** Parse the original `access-results.zip` locally in the browser. Save structured extracted records needed for continuity—including full email addresses, payer emails, roles, statuses, source file/record references, timestamps, and findings—to the central database after the customer chooses to save the case and receives a clear explanation. Do not retain the original ZIP binary by default; make file archival a separate explicit feature if later required.
9. **Authentication and authorization.** Customer authentication must be verified by a trusted identity mechanism. Operator/admin access must be separate, allowlisted, and protected (prefer MFA/Cloudflare Access where compatible). The Worker must derive identity from verified server-side authentication, never from a `role`, `user_id`, or `is_admin` value supplied by frontend JavaScript.
10. **No account credentials.** Never request or store Roblox passwords, OTPs, backup codes, authenticator secrets, `.ROBLOSECURITY`, session tokens, private keys, CVV, or full payment-card numbers. This restriction does not apply to ordinary email addresses or payer email addresses, which must remain visible as specified above.
11. **Notice, purpose, retention, and user controls.** Before first persistent save, explain what fields are stored, why they are stored, who can view them (the customer and authorized operator), which services process them, and how to correct/export/delete them. Define an actual retention schedule before production. Do not promise unlimited storage or retain information without a defined business purpose.
12. **Database safety.** Use parameterized SQL statements, authenticated Worker routes, per-record owner checks, rate limits, secure transport, protected backups, tested migrations, and restore procedures. Keep D1 production and staging databases separate. Do not expose database credentials or secrets in frontend assets.
13. **AI transmissions.** Full emails remain visible and stored in RSI. When an AI task requires exact email/billing values, include them unmasked in the preview and send only after the customer explicitly confirms the exact context. Never send Roblox credentials or unrelated case records. No case context may be sent merely by opening the page or switching cases.
14. **Worker logging.** Do not write full case bodies, complete email values, payer emails, receipts, ticket messages, or parsed records to routine runtime logs. Keep a separate operator audit trail containing actor, action, record ID, timestamp, and result, without duplicating all case contents into logs.
15. **Cookie/session design.** Cookies may hold only the authentication provider's session material or an opaque random workspace ID according to the selected auth design. Never place Roblox usernames, case details, email addresses, payer emails, or receipts in cookies.
16. **No visitor MAC collection.** A website cannot obtain a visitor's physical MAC address through normal browser APIs. Analyze a MAC value only if it exists in a supplied export.
17. **No false device identity.** Browser fingerprints and IPs are not definitive proof of a person or device.
18. **Correction and deletion.** Customers can request correction, export, and deletion of their own profile/cases. Deletion must cascade to owned case data according to the declared retention policy, while aggregate recurrence counts must be recalculated or retained only in a genuinely non-identifying form where appropriate.

### Regulatory implementation note

An email address can be personal data under GDPR when it relates to an identifiable person; recording, storing, retrieving, and displaying it are forms of processing. This is a legal handling requirement, not an RSI case category and not a requirement to mask the address in the RSI interface. If the service is operated in the EU or handles people in the EU, provide a transparent notice, stated purpose and legal basis, retention information, access/correction/deletion routes, and appropriate security controls. See the European Commission's explanation of personal data and processing and its GDPR principles: https://commission.europa.eu/law/law-topic/data-protection/data-protection-explained_en and https://commission.europa.eu/law/law-topic/data-protection/information-and-businesses/principles-gdpr_en

---

## 8. Evidence quality and knowledge governance

RSI must separate three categories of knowledge:

### A. Source-derived facts

A value found directly in the user's export or an exact recorded support message. Store source reference, timestamp, and extraction method.

### B. User-reported facts

A statement the user enters, such as a Portal message, email access status, purchase made by them, or an account incident date. Preserve who reported it and when. Do not relabel it as independently verified.

### C. Analytical interpretation

An inference derived from one or more facts. It must include its supporting evidence IDs, assumptions, uncertainty, limitations, and engine/rule version.

### Rule registry

Every Roblox-specific rule that affects a recommendation must be registered with:

- Rule ID and version.
- Exact rule text.
- Supported evidence.
- Official source or documented empirical source.
- Last reviewed date.
- Confidence and known limitations.
- Whether it is a hard validation rule, a heuristic, or a user-facing advisory.

Rules about first email, billing, age transition, portal windows, device recognition, account recovery, and moderation must not be hard-coded as absolute guarantees unless reliable current evidence supports that interpretation. If a rule is based on user experience rather than official documentation, label it accordingly.

---

## 9. Cloudflare and backend strategy

Current service identity is `alberopbr`. The checked-in `wrangler.jsonc` declares an AI binding and an `ALBER_CACHE` KV namespace; no D1 binding was present in the inspected configuration. Verify this against the live Cloudflare dashboard and existing authorization.

### Target persistent database

Cloudflare D1 is the preferred first candidate for structured RSI customer and case records because it is a relational SQL database accessible from a Worker through a D1 binding. Verify account availability, region/plan constraints, limits, and current documentation before creating it. If an existing approved relational database already exists, evaluate it rather than creating a duplicate.

Target Worker binding name: `RSI_DB` (proposed; verify naming collision before use).

Use D1 for:

- Customer profiles and verified auth-subject mapping.
- Roblox username recurrence index.
- Cases and claimant/ownership assessment.
- Full email records and roles.
- Payment transactions and payer email addresses.
- Structured extracted records and evidence references.
- Timeline and analysis results.
- Portal attempts and support tickets/replies.
- Customer visit and case submission counts.
- Operator audit events.

Use existing `ALBER_CACHE` only for cache/temporary operations after inspecting its actual current usage. Do not store the authoritative customer case database in KV.

### Keep ZIP parsing local, persist structured results

- Parse original ZIP/CSV files locally in the browser.
- Persist structured extracted records and case information to D1 through authenticated Worker API routes after the customer chooses to save the case.
- Store full email and payer email values, not display masks.
- Do not upload or archive the original ZIP binary by default.
- If raw file archival is later required, design it as a separate explicit feature with a dedicated object-storage policy and customer controls.

### Authentication and API

- Identify the customer through a verified authentication provider and immutable auth subject.
- Protect customer API routes by verified user identity and case ownership.
- Protect operator routes with a separate administrator allowlist and strong authentication (Cloudflare Access/MFA where compatible).
- Do not accept client-supplied admin flags or owner IDs as authorization.
- Use prepared/parameterized SQL queries and validate every request.
- Keep staging and production databases separate.

### Keep Cloudflare responsible for

- Existing AI gateway/provider routing.
- Existing Workers AI fallback.
- Authenticated customer API and D1 persistence.
- Restricted operator/admin API.
- Existing network-information endpoint if retained and justified.
- Cache/temporary service functions through the existing KV namespace where appropriate.

### Do not put in KV or routine logs

- The authoritative full case database.
- Complete case bodies or all parsed records.
- Passwords, OTPs, backup codes, authenticator secrets, `.ROBLOSECURITY`, session tokens, private keys, or full card data.
- Routine logs must not duplicate full email addresses, payer emails, receipts, support messages, or evidence contents.

### Environments, migrations, and releases

- Create a staging D1 database first; test migrations and API behavior with synthetic data.
- Create/attach the production database only after staging tests, authentication, and access checks pass.
- Store versioned SQL migrations in the repository.
- Backup and verify restore before destructive migrations; test the supported point-in-time recovery/backups available for the selected D1 database.
- Do not expose production data/secrets to preview deployments.
- Keep Worker deployment independent from GitHub Pages deployment.
- A frontend-only release should not deploy the Worker unless Worker code/config actually changed.
- Record database IDs and bindings in deployment configuration, never actual secret values in frontend code.

### Access and authorization

Use the existing Cloudflare authorization in the Antigravity environment if it is available. Verify access, do not claim it merely from the dashboard URL. Never ask the user to paste API tokens or secret values into chat.

Official Cloudflare technical references to verify during implementation:
- D1 getting started and Worker binding: https://developers.cloudflare.com/d1/get-started/
- D1 Worker API: https://developers.cloudflare.com/d1/worker-api/d1-database/
- D1 migrations: https://developers.cloudflare.com/d1/reference/migrations/

## 10. JavaScript source, build, and obfuscation strategy

The final public website must continue to load an obfuscated JavaScript bundle.

Required pipeline:

`Canonical Source → Tests → Bundle → javascript-obfuscator → Production Bundle → Production Tests → Release`

Rules:

- Readable source is the source of truth.
- `core.min.js` is a generated production artifact, not the primary file to edit.
- Preserve the currently working obfuscator settings unless tests justify a change.
- Do not use plain minification as a substitute for obfuscation.
- Do not expose source maps unintentionally.
- Do not embed API keys or secrets in frontend code; obfuscation is not encryption.
- Pin Node.js and all build-tool versions (including `javascript-obfuscator` and CSS tooling) in project configuration and a committed lockfile. Avoid unpinned `npx --yes` calls that fetch whichever version is current.
- Build reproducibility must be tested from a clean checkout/workspace.
- Run regression tests against the final obfuscated bundle, not only the readable source.
- Update the cache-busting query/version consistently.
- Never report obfuscation as complete unless the command ran and the generated production bundle passed tests.

The current reports document a historical command resembling:

```bash
# Historical reference only — do not use this unpinned command for a release build.
npx --yes javascript-obfuscator private/ai/home/core.js --output core.min.js --compact true --string-array true --string-array-encoding base64
```

The actual source layout, installed version, and integration script must be verified. For release builds, pin `javascript-obfuscator` as a project development dependency, commit the lockfile, and invoke the locally locked executable through a project script (for example, `npm run build:production`). Never fetch an unpinned package version at release time.

---

## 11. Testing strategy

Use multiple layers of tests.

### Unit tests

- Schema validation and migrations.
- Email-role classification.
- Verification/control status separation.
- First-vs-later billing.
- Timestamp normalization.
- Evidence provenance.
- Missing-data states.
- Analysis rule correctness.
- AI sanitization and output validation.

### Integration tests

- ZIP → CSV → normalized records → engines → evidence → dashboard.
- Case create/open/switch/update/archive/delete.
- Case export/import round-trip.
- Objective → permitted stages → objective-specific navigation.
- Active case → AI context → Worker → validated response.

### Isolation tests

Create two distinct cases with different usernames, emails, files, timelines, transactions, Portal attempts, tickets, and AI history. Switch repeatedly and verify no values cross boundaries.

### UI/browser tests

- Arabic RTL and all other LTR languages.
- Desktop/tablet/mobile layouts.
- Keyboard navigation and visible focus.
- Stage gating and back navigation.
- Empty/loading/error/success states.
- No duplicate IDs or unbound controls.
- No horizontal overflow or overlapping elements.
- CSS tokens and component states render consistently.
- RTL/LTR layout uses logical properties correctly.
- Mobile/tablet/desktop CSS breakpoints pass visual checks.
- Reduced-motion and focus-visible styles work.
- Production stylesheet loads without 404s or console errors.

### Forensic golden tests

Maintain sanitized fixtures with expected parsed records and findings. Every rule change must update tests and provide a rationale. Never use real private user exports as committed test fixtures.

### Release tests

- Clean build.
- Obfuscation success.
- Production HTML references exact new bundle.
- Minified/obfuscated runtime test.
- Worker contract test if changed.
- Final smoke test on staging/preview.
- Rollback procedure checked.

Existing reports claim tests A–Z and 52 Phase 1 tests passed. Re-run them from available source and document the actual current result; do not copy old PASS status forward without execution.

---

## 12. Release and versioning policy

Use separate version identities:

- **Product release:** e.g. `Alber OPBR v3.x.y`.
- **RSI behavioral spec:** e.g. `RSI v0.4.0` until the underlying spec is intentionally revised.
- **Case schema:** legacy `RSI-CASE-2.1`; target `RSI-CASE-2.2`.
- **AI context contract:** e.g. `RSI-AI-CONTEXT-1.1`.
- **Engine versions:** independent identifiers for rule changes.
- **Worker deployment/version:** Cloudflare-provided deployment identity.

Do not use one displayed version string for all components.

A release requires:

1. Feature branch tests pass.
2. Source/build artifacts are reproducible from the canonical readable source and pinned toolchain.
3. Final obfuscated bundle passes tests.
4. Data migrations are tested.
5. Cloudflare changes (if any) are independently tested.
6. Release notes and rollback details are written.
7. User reviews and approves production promotion.

Never automatically merge or deploy production from an experimental branch.

---

## 13. Documentation set to maintain

Keep these documents updated as the project grows:

- `RSI_MASTER_PROJECT_PLAN_v1.3.0.md` — overall roadmap and permanent constraints.
- `RSI_UI_DESIGN_SYSTEM_AND_CSS_ARCHITECTURE_v1.2.0.md` — canonical CSS layers, tokens, component rules, RTL/LTR, responsive behavior, and stylesheet build.
- `RSI_ARCHITECTURE.md` — current architecture and component boundaries.
- `RSI_DATA_MODEL_AND_MODULE_CONTRACTS_v1.3.0.md` — schemas and engine inputs/outputs.
- `RSI_RULE_REGISTRY.md` — evidence-backed Roblox rules and review history.
- `RSI_ACCESS_AND_DATA_HANDLING_REVIEW.md` — access control, database security, authentication, retention, and data-handling decisions.
- `RSI_TEST_STRATEGY.md` — test matrix, fixtures, and regression policy.
- `RSI_RELEASE_CHECKLIST.md` — build, obfuscation, deployment, rollback.
- `CHANGELOG.md` — changes users can understand.
- Phase reports — what actually changed and which tests actually ran.

Use Architecture Decision Records (`ADR-0001`, `ADR-0002`, `ADR-0003`, etc.) for decisions that affect data formats, customer access, Worker behavior, source/build layout, or compatibility.

---

## 14. Priority backlog

### P0 — Correctness and safety

- Verify source of truth and build pipeline.
- Ensure multi-case isolation.
- Preserve evidence provenance.
- Fix inaccurate claims about browser-accessible device data.
- Reconcile conflicting rules and email-role naming.
- Verify Worker and AI data boundaries.
- Obfuscate and test the final production bundle.

### P1 — Core experience

- Single Gateway.
- Case Manager.
- Objective-specific workspaces.
- RSI Analysis Dashboard.
- Timeline and evidence ledger.
- Support/TEMP/ticket workflow.

### P2 — Reliability and portability

- Validated JSON export/import.
- Schema migrations.
- Large-file handling.
- Accessibility and mobile polish.
- Diagnostics and self-test.
- Reproducible builds and CI.

### P3 — Future enhancements

- Optional encrypted local backup.
- Advanced report/PDF generation.
- Optional case comparison.
- Additional export adapters and languages.
- Offline/PWA support.
- Optional local AI provider.

P3 items must not delay P0/P1 correctness.

---

## 15. Definition of Done — global standard

A phase is complete only when:

- Its requirements are implemented in source code.
- Its actual changed files are documented.
- No existing required feature regressed.
- Automated tests were executed and results recorded.
- Manual/browser checks were performed where relevant.
- Data/privacy implications are documented.
- Version/schema compatibility is preserved or migrated.
- The final production JavaScript bundle is built and obfuscated when frontend logic changes.
- The production CSS stylesheet is generated/minified and verified when UI styling changes.
- No unsupported claim of completion is made.
- Remaining limitations are listed honestly.

A report, UI mockup, placeholder, or old test report alone does not satisfy Definition of Done.

---

## 16. Immediate next action

Start with Phase 0 verification using the real local Antigravity workspace. Include CSS source discovery and styling migration planning alongside JavaScript source/build discovery. Confirm the canonical source files, actual active modules, tests, build scripts, and Cloudflare authorization. Then execute the phases in dependency order, reusing verified implementations and only rebuilding what is missing or defective.

The project must move forward as one coherent RSI system, not as disconnected redesign tasks.
