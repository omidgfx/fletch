-- Fletch Downloader v3 — SQLite reference schema
-- The application creates this schema automatically. No sqlite3 CLI is required.
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;

CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS queues (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  max_concurrent INTEGER NOT NULL DEFAULT 2 CHECK(max_concurrent BETWEEN 1 AND 32),
  default_chunk_count INTEGER NOT NULL DEFAULT 4 CHECK(default_chunk_count BETWEEN 1 AND 16),
  default_directory TEXT NOT NULL DEFAULT '',
  pause_behavior TEXT NOT NULL DEFAULT 'HOLD' CHECK(pause_behavior IN ('HOLD','RELEASE')),
  enabled INTEGER NOT NULL DEFAULT 1,
  built_in INTEGER NOT NULL DEFAULT 0,
  schedule_enabled INTEGER NOT NULL DEFAULT 0,
  schedule_start TEXT NOT NULL DEFAULT '00:00',
  schedule_end TEXT NOT NULL DEFAULT '23:59',
  schedule_days TEXT NOT NULL DEFAULT '[0,1,2,3,4,5,6]',
  queue_kind TEXT NOT NULL DEFAULT 'ROUTINE',
  runtime_state TEXT NOT NULL DEFAULT 'READY',
  run_mode TEXT,
  session_start_at INTEGER,
  session_end_at INTEGER,
  handled_window_key TEXT,
  active_window_key TEXT,
  archived_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS downloads (
  id TEXT PRIMARY KEY,
  url TEXT NOT NULL,
  filename TEXT NOT NULL,
  directory TEXT NOT NULL DEFAULT '',
  storage_root TEXT NOT NULL,
  total_size INTEGER,
  downloaded_size INTEGER NOT NULL DEFAULT 0,
  chunk_count INTEGER NOT NULL DEFAULT 1,
  supports_range INTEGER,
  status TEXT NOT NULL DEFAULT 'PARKED',
  queue_id TEXT NOT NULL REFERENCES queues(id) ON DELETE RESTRICT,
  priority INTEGER NOT NULL DEFAULT 0,
  scheduled_at INTEGER,
  error_message TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER,
  started_at INTEGER,
  last_started_at INTEGER,
  elapsed_ms INTEGER NOT NULL DEFAULT 0,
  UNIQUE(storage_root, directory, filename)
);
CREATE TABLE IF NOT EXISTS chunks (
  id TEXT PRIMARY KEY,
  download_id TEXT NOT NULL REFERENCES downloads(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  start_byte INTEGER NOT NULL,
  end_byte INTEGER,
  downloaded_bytes INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'PENDING',
  UNIQUE(download_id, chunk_index)
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS statistics (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  lifetime_created INTEGER NOT NULL DEFAULT 0,
  lifetime_completed INTEGER NOT NULL DEFAULT 0,
  lifetime_failed INTEGER NOT NULL DEFAULT 0,
  lifetime_received_bytes INTEGER NOT NULL DEFAULT 0,
  started_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_downloads_status_created ON downloads(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_downloads_queue_status_priority ON downloads(queue_id, status, priority DESC, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_downloads_scheduled ON downloads(scheduled_at) WHERE status = 'SCHEDULED';
CREATE INDEX IF NOT EXISTS idx_chunks_download ON chunks(download_id, chunk_index);
