CREATE TABLE IF NOT EXISTS watch_search_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  raw_query VARCHAR(120) NOT NULL,
  normalized_query VARCHAR(120) NOT NULL,
  detected_brand VARCHAR(60) NOT NULL DEFAULT '',
  detected_reference VARCHAR(80) NOT NULL DEFAULT '',
  category_filter VARCHAR(20) NOT NULL DEFAULT 'all',
  result_count INT NOT NULL DEFAULT 0,
  original_result_count INT NOT NULL DEFAULT 0,
  visitor_hash CHAR(64) NOT NULL,
  lang VARCHAR(2) NOT NULL DEFAULT 'fa',
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS watch_search_events_created_idx
  ON watch_search_events (created_at DESC);

CREATE INDEX IF NOT EXISTS watch_search_events_norm_created_idx
  ON watch_search_events (normalized_query, created_at DESC);

CREATE INDEX IF NOT EXISTS watch_search_events_brand_created_idx
  ON watch_search_events (detected_brand, created_at DESC);

CREATE INDEX IF NOT EXISTS watch_search_events_orig_created_idx
  ON watch_search_events (original_result_count, created_at DESC);

CREATE TABLE IF NOT EXISTS watch_demand_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand VARCHAR(80) NOT NULL,
  model_query VARCHAR(200) NOT NULL,
  reference_code VARCHAR(80) NOT NULL DEFAULT '',
  normalized_key VARCHAR(160) NOT NULL,
  budget_toman DECIMAL(16, 0),
  customer_name VARCHAR(120) NOT NULL DEFAULT '',
  contact VARCHAR(254) NOT NULL DEFAULT '',
  notes VARCHAR(1500) NOT NULL DEFAULT '',
  source VARCHAR(32) NOT NULL DEFAULT 'catalog_form',
  status VARCHAR(24) NOT NULL DEFAULT 'new',
  linked_watch_id UUID REFERENCES watches(id) ON DELETE SET NULL,
  admin_notes VARCHAR(1000) NOT NULL DEFAULT '',
  lang VARCHAR(2) NOT NULL DEFAULT 'fa',
  visitor_hash CHAR(64) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS watch_demand_requests_status_created_idx
  ON watch_demand_requests (status, created_at DESC);

CREATE INDEX IF NOT EXISTS watch_demand_requests_brand_created_idx
  ON watch_demand_requests (brand, created_at DESC);

CREATE INDEX IF NOT EXISTS watch_demand_requests_norm_key_idx
  ON watch_demand_requests (normalized_key);
