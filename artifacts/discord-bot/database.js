const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const db = new DatabaseSync(path.join(__dirname, 'data.db'));

db.exec('PRAGMA journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS watchlist (
    user_id TEXT PRIMARY KEY,
    username TEXT,
    reason TEXT,
    added_by TEXT,
    added_by_id TEXT,
    added_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS warnings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    username TEXT,
    reason TEXT,
    warned_by TEXT,
    warned_by_id TEXT,
    warned_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    username TEXT,
    note TEXT,
    added_by TEXT,
    added_by_id TEXT,
    added_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS incidents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT,
    user_id TEXT,
    username TEXT,
    details TEXT,
    moderator TEXT,
    moderator_id TEXT,
    created_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS trusted_webhooks (
    webhook_id TEXT PRIMARY KEY,
    webhook_name TEXT,
    channel_id TEXT,
    added_by TEXT,
    added_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS trusted_bots (
    bot_id TEXT PRIMARY KEY,
    bot_name TEXT,
    added_by TEXT,
    added_by_id TEXT,
    added_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS backups (
    id TEXT PRIMARY KEY,
    name TEXT,
    created_at INTEGER,
    created_by TEXT,
    created_by_id TEXT,
    role_count INTEGER,
    channel_count INTEGER,
    data TEXT
  );

  CREATE TABLE IF NOT EXISTS mod_actions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT,
    user_id TEXT,
    username TEXT,
    moderator TEXT,
    moderator_id TEXT,
    reason TEXT,
    created_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS join_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT,
    joined_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS raid_mode (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    active INTEGER DEFAULT 0,
    activated_at INTEGER,
    duration_minutes INTEGER,
    activated_by TEXT
  );

  INSERT OR IGNORE INTO raid_mode (id, active, activated_at, duration_minutes, activated_by)
  VALUES (1, 0, 0, 30, NULL);

  CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    channel_id TEXT UNIQUE,
    user_id TEXT,
    username TEXT,
    reason TEXT,
    type TEXT DEFAULT 'support',
    course TEXT,
    claimed_by TEXT,
    claimed_by_id TEXT,
    created_at INTEGER,
    status TEXT DEFAULT 'open'
  );
`);

module.exports = db;
