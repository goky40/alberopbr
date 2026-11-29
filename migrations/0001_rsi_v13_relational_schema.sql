-- RSI v1.3.0 Relational Schema (Staging & Future Production D1)
-- Migration: 0001_rsi_v13_relational_schema.sql
-- Enforces strict customer ownership, full unmasked email & payer_email storage,
-- independent customer visits vs Roblox account recurrence counters, and admin audit trail.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS rsi_users (
  user_id TEXT PRIMARY KEY,
  auth_provider TEXT NOT NULL,
  auth_subject TEXT NOT NULL,
  verified_email TEXT NOT NULL,
  display_name TEXT,
  created_at TEXT NOT NULL,
  last_login_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  visit_count INTEGER NOT NULL DEFAULT 1,
  account_status TEXT NOT NULL DEFAULT 'ACTIVE',
  notice_version_accepted TEXT,
  notice_accepted_at TEXT,
  retention_policy_days INTEGER NOT NULL DEFAULT 365,
  UNIQUE(auth_provider, auth_subject)
);

CREATE TABLE IF NOT EXISTS rsi_workspaces (
  workspace_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES rsi_users(user_id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  last_opened_at TEXT NOT NULL,
  sync_meta_json TEXT
);

CREATE TABLE IF NOT EXISTS roblox_accounts (
  roblox_account_id TEXT PRIMARY KEY,
  normalized_username TEXT NOT NULL UNIQUE,
  display_username TEXT NOT NULL,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  submission_count INTEGER NOT NULL DEFAULT 0,
  distinct_customer_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS rsi_cases (
  case_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES rsi_users(user_id) ON DELETE CASCADE,
  roblox_account_id TEXT REFERENCES roblox_accounts(roblox_account_id) ON DELETE SET NULL,
  schema_version TEXT NOT NULL DEFAULT 'RSI-CASE-2.2',
  case_name TEXT,
  username TEXT,
  display_name TEXT,
  data_file_status TEXT NOT NULL DEFAULT 'NOT_PROVIDED',
  objective INTEGER,
  claimant_relationship TEXT NOT NULL DEFAULT 'UNKNOWN',
  claimant_details TEXT,
  ownership_assessment_status TEXT NOT NULL DEFAULT 'NOT_ASSESSED',
  ownership_assessment_reason TEXT,
  ownership_evidence_refs_json TEXT,
  workflow_stage TEXT NOT NULL DEFAULT 'GATEWAY',
  lifecycle_status TEXT NOT NULL DEFAULT 'DRAFT',
  stale_analysis INTEGER NOT NULL DEFAULT 0,
  snapshot_json TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  archived_at TEXT
);

CREATE TABLE IF NOT EXISTS case_emails (
  email_id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES rsi_cases(case_id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES rsi_users(user_id) ON DELETE CASCADE,
  email_address TEXT NOT NULL,
  roles_json TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'UNKNOWN',
  disabled_status TEXT NOT NULL DEFAULT 'UNKNOWN',
  control_status TEXT NOT NULL DEFAULT 'UNKNOWN',
  portal_outcome TEXT NOT NULL DEFAULT 'NOT_TESTED',
  source_refs_json TEXT,
  added_utc TEXT,
  updated_utc TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS billing_records (
  payment_id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES rsi_cases(case_id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES rsi_users(user_id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'UNKNOWN',
  transaction_reference TEXT,
  transaction_timestamp TEXT,
  payer_email TEXT,
  billing_sequence TEXT NOT NULL DEFAULT 'UNKNOWN',
  payer_email_status TEXT NOT NULL DEFAULT 'NOT_PROVIDED',
  amount REAL,
  currency TEXT,
  source_refs_json TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS case_evidence (
  evidence_id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES rsi_cases(case_id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES rsi_users(user_id) ON DELETE CASCADE,
  source_file TEXT,
  record_reference TEXT,
  field_name TEXT,
  raw_value TEXT,
  normalized_value TEXT,
  classification TEXT NOT NULL DEFAULT 'UNKNOWN',
  source_timestamp TEXT,
  timezone TEXT,
  extraction_method TEXT,
  conflict_note TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS case_events (
  event_id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES rsi_cases(case_id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES rsi_users(user_id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  source_timestamp_raw TEXT,
  normalized_timestamp TEXT,
  timezone TEXT,
  source_refs_json TEXT,
  classification TEXT NOT NULL DEFAULT 'EXTRACTED_FACT',
  limitations TEXT,
  display_summary TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS analysis_runs (
  run_id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES rsi_cases(case_id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES rsi_users(user_id) ON DELETE CASCADE,
  engine_id TEXT NOT NULL,
  engine_version TEXT NOT NULL,
  status TEXT NOT NULL,
  findings_json TEXT,
  evidence_refs_json TEXT,
  warnings_json TEXT,
  limitations_json TEXT,
  generated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS portal_attempts (
  attempt_id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES rsi_cases(case_id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES rsi_users(user_id) ON DELETE CASCADE,
  selected_method TEXT,
  visible_methods_json TEXT,
  email_succeeded INTEGER NOT NULL DEFAULT 0,
  second_factor_succeeded INTEGER NOT NULL DEFAULT 0,
  overall_result TEXT,
  notes TEXT,
  source_classification TEXT NOT NULL DEFAULT 'USER_REPORTED',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS support_tickets (
  ticket_row_id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES rsi_cases(case_id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES rsi_users(user_id) ON DELETE CASCADE,
  ticket_number TEXT,
  channel TEXT,
  reply_class TEXT,
  summary TEXT,
  status TEXT,
  opened_at TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_conversations (
  conversation_id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES rsi_cases(case_id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES rsi_users(user_id) ON DELETE CASCADE,
  provider_model TEXT,
  context_schema_version TEXT DEFAULT 'RSI-AI-CONTEXT-1.1',
  messages_json TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS customer_activity (
  activity_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES rsi_users(user_id) ON DELETE CASCADE,
  session_started_at TEXT NOT NULL,
  session_last_seen_at TEXT NOT NULL,
  visit_incremented INTEGER NOT NULL DEFAULT 1,
  auth_method TEXT
);

CREATE TABLE IF NOT EXISTS admin_audit_log (
  audit_id TEXT PRIMARY KEY,
  admin_actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target_record_id TEXT,
  target_type TEXT,
  result TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cases_user ON rsi_cases(user_id, updated_at);
CREATE INDEX IF NOT EXISTS idx_cases_roblox ON rsi_cases(roblox_account_id);
CREATE INDEX IF NOT EXISTS idx_emails_case ON case_emails(case_id, user_id);
CREATE INDEX IF NOT EXISTS idx_billing_case ON billing_records(case_id, user_id);
CREATE INDEX IF NOT EXISTS idx_evidence_case ON case_evidence(case_id, user_id);
CREATE INDEX IF NOT EXISTS idx_events_case ON case_events(case_id, normalized_timestamp);
CREATE INDEX IF NOT EXISTS idx_runs_case ON analysis_runs(case_id);
CREATE INDEX IF NOT EXISTS idx_activity_user ON customer_activity(user_id, session_last_seen_at);
CREATE INDEX IF NOT EXISTS idx_admin_audit_time ON admin_audit_log(created_at);
