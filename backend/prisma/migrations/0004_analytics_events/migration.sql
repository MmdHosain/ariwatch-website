CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type VARCHAR(32) NOT NULL DEFAULT 'page_view',
  visitor_hash CHAR(64) NOT NULL,
  session_id VARCHAR(64) NOT NULL,
  path VARCHAR(300) NOT NULL,
  lang VARCHAR(2) NOT NULL DEFAULT 'fa',
  watch_id UUID,
  referrer_host VARCHAR(160) NOT NULL DEFAULT '',
  utm_source VARCHAR(80) NOT NULL DEFAULT '',
  utm_medium VARCHAR(80) NOT NULL DEFAULT '',
  utm_campaign VARCHAR(100) NOT NULL DEFAULT '',
  device_type VARCHAR(16) NOT NULL DEFAULT 'desktop',
  browser VARCHAR(32) NOT NULL DEFAULT 'other',
  country VARCHAR(8) NOT NULL DEFAULT '',
  user_id UUID,
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS analytics_events_created_idx
  ON analytics_events (created_at DESC);

CREATE INDEX IF NOT EXISTS analytics_events_type_created_idx
  ON analytics_events (event_type, created_at DESC);

CREATE INDEX IF NOT EXISTS analytics_events_watch_created_idx
  ON analytics_events (watch_id, created_at DESC);

CREATE INDEX IF NOT EXISTS analytics_events_visitor_created_idx
  ON analytics_events (visitor_hash, created_at DESC);
