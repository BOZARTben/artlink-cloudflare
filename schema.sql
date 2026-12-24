CREATE TABLE IF NOT EXISTS links (
  id TEXT PRIMARY KEY,
  original_url TEXT NOT NULL,
  short_slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL DEFAULT '',
  clicks INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  redirect_code INTEGER NOT NULL DEFAULT 302,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_clicked_at TEXT NOT NULL DEFAULT '',
  qr_color TEXT NOT NULL DEFAULT '#06B6D4',
  qr_bg TEXT NOT NULL DEFAULT '#FFFFFF'
);

CREATE TABLE IF NOT EXISTS daily_clicks (
  link_id TEXT NOT NULL,
  day TEXT NOT NULL,
  clicks INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (link_id, day),
  FOREIGN KEY (link_id) REFERENCES links(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_links_created_at ON links(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_daily_clicks_day ON daily_clicks(day);
