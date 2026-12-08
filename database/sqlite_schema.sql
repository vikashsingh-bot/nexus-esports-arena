-- =============================================================================
-- Project: Nexus Esports Arena - Portable SQLite Database Schema & Seed
-- Course:  Project-I (B308), BCA 3rd Semester, Session 2026-27
-- File:    database/sqlite_schema.sql
-- Usage:   sqlite3 nexus_arena.db < database/sqlite_schema.sql
-- =============================================================================

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS tournaments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game_key TEXT UNIQUE NOT NULL,
  display_title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  category TEXT NOT NULL,
  category_label TEXT NOT NULL,
  image_path TEXT NOT NULL,
  format TEXT NOT NULL,
  prize_pool INTEGER NOT NULL,
  event_date TEXT NOT NULL,
  time_label TEXT NOT NULL,
  viewers_label TEXT NOT NULL,
  max_slots INTEGER NOT NULL,
  registered_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'OPEN'
);

CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  player_name TEXT NOT NULL,
  account_status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_login TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS registrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entry_code TEXT UNIQUE NOT NULL,
  player_name TEXT NOT NULL,
  email TEXT NOT NULL,
  team_name TEXT DEFAULT '',
  game TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'VERIFIED',
  registered_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(email, game)
);

CREATE INDEX IF NOT EXISTS idx_reg_game ON registrations(game);
CREATE INDEX IF NOT EXISTS idx_reg_email ON registrations(email);

CREATE TABLE IF NOT EXISTS leaderboard (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  team_or_player TEXT NOT NULL,
  game TEXT NOT NULL,
  matches_played INTEGER NOT NULL,
  wins INTEGER NOT NULL,
  points INTEGER NOT NULL,
  college TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Suggestion',
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'NEW',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'SUPER_ADMIN',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
