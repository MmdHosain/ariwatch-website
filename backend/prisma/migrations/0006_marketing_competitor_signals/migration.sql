CREATE TABLE IF NOT EXISTS competitor_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_name VARCHAR(120) NOT NULL,
  source_type VARCHAR(32) NOT NULL DEFAULT 'competitor_store',
  signal_kind VARCHAR(32) NOT NULL DEFAULT 'competitor_bestseller',
  brand VARCHAR(80) NOT NULL,
  model_name VARCHAR(200) NOT NULL,
  reference_code VARCHAR(80) NOT NULL DEFAULT '',
  normalized_key VARCHAR(160) NOT NULL,
  price_toman DECIMAL(16, 0),
  price_usd DECIMAL(12, 2),
  in_stock BOOLEAN NOT NULL DEFAULT TRUE,
  popularity_score INT NOT NULL DEFAULT 60,
  url VARCHAR(2000) NOT NULL DEFAULT '',
  notes VARCHAR(1500) NOT NULL DEFAULT '',
  observed_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS competitor_signals_source_key_kind_uq
  ON competitor_signals (source_name, normalized_key, signal_kind);

CREATE INDEX IF NOT EXISTS competitor_signals_brand_obs_idx
  ON competitor_signals (brand, observed_at DESC);

CREATE INDEX IF NOT EXISTS competitor_signals_type_obs_idx
  ON competitor_signals (source_type, observed_at DESC);

CREATE INDEX IF NOT EXISTS competitor_signals_norm_key_idx
  ON competitor_signals (normalized_key);
