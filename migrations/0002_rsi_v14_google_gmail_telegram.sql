-- RSI v1.4.0 Unified Google Auth, Owner Hash Role, Gmail Monitor & Telegram Schema
-- Migration: 0002_rsi_v14_google_gmail_telegram.sql
-- Extends existing 0001 tables in place using authoritative user_id and case_id keys.

PRAGMA foreign_keys = ON;

ALTER TABLE rsi_users ADD COLUMN google_sub TEXT;
ALTER TABLE rsi_users ADD COLUMN google_email TEXT;
ALTER TABLE rsi_users ADD COLUMN email_sha256_hash TEXT;
ALTER TABLE rsi_users ADD COLUMN role TEXT NOT NULL DEFAULT 'CUSTOMER';
ALTER TABLE rsi_users ADD COLUMN is_banned INTEGER NOT NULL DEFAULT 0;
ALTER TABLE rsi_users ADD COLUMN ban_reason TEXT;
ALTER TABLE rsi_users ADD COLUMN banned_at TEXT;
ALTER TABLE rsi_users ADD COLUMN banned_by TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_rsi_users_google_sub ON rsi_users(google_sub);
CREATE INDEX IF NOT EXISTS idx_rsi_users_email_hash ON rsi_users(email_sha256_hash);

CREATE TABLE IF NOT EXISTS customer_oauth_connections (
  connection_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES rsi_users(user_id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'google_gmail',
  granted_scope TEXT NOT NULL,
  encrypted_access_token TEXT NOT NULL,
  encrypted_refresh_token TEXT,
  token_expires_at TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, provider)
);

CREATE TABLE IF NOT EXISTS case_tickets (
  ticket_id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES rsi_cases(case_id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES rsi_users(user_id) ON DELETE CASCADE,
  ticket_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'CONFIRMED',
  source TEXT NOT NULL DEFAULT 'USER',
  discovered_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(case_id, ticket_number)
);

CREATE TABLE IF NOT EXISTS gmail_monitored_messages (
  message_row_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES rsi_users(user_id) ON DELETE CASCADE,
  gmail_message_id TEXT NOT NULL,
  gmail_thread_id TEXT,
  case_id TEXT REFERENCES rsi_cases(case_id) ON DELETE SET NULL,
  ticket_number TEXT,
  match_state TEXT NOT NULL DEFAULT 'UNLINKED',
  ai_classification TEXT,
  ai_summary_ar TEXT,
  sanitized_subject TEXT,
  reply_approved INTEGER NOT NULL DEFAULT 0,
  telegram_notified INTEGER NOT NULL DEFAULT 0,
  received_at TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(user_id, gmail_message_id)
);

CREATE TABLE IF NOT EXISTS customer_telegram_settings (
  user_id TEXT PRIMARY KEY REFERENCES rsi_users(user_id) ON DELETE CASCADE,
  encrypted_bot_token TEXT NOT NULL,
  chat_id TEXT NOT NULL,
  is_enabled INTEGER NOT NULL DEFAULT 1,
  notify_on_new_message INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_case_tickets_user_num ON case_tickets(user_id, ticket_number);
CREATE INDEX IF NOT EXISTS idx_gmail_msg_thread ON gmail_monitored_messages(user_id, gmail_thread_id);
CREATE INDEX IF NOT EXISTS idx_gmail_msg_state ON gmail_monitored_messages(user_id, match_state);
