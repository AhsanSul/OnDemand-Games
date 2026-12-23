CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  creator TEXT NOT NULL,
  description TEXT NOT NULL,
  genre TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]',
  entrypoint TEXT NOT NULL DEFAULT 'index.html',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  play_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS games_status_created_at
  ON games (status, created_at DESC);

CREATE INDEX IF NOT EXISTS games_genre_status
  ON games (genre, status);
