-- RSI v1.4.2 Customer Device MAC Addresses linked to authenticated Google user
-- Migration: 0003_customer_device_macs.sql

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS customer_device_macs (
  mac_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES rsi_users(user_id) ON DELETE CASCADE,
  normalized_mac TEXT NOT NULL,
  raw_mac TEXT NOT NULL,
  label TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, normalized_mac)
);

CREATE INDEX IF NOT EXISTS idx_customer_device_macs_user ON customer_device_macs(user_id);
