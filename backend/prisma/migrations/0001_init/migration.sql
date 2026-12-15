-- Baseline idempotent migration consolidating schema.sql and features/01..07.sql
CREATE TABLE IF NOT EXISTS watches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name VARCHAR(255) NOT NULL,
  description TEXT NOT NULL, price NUMERIC(16, 2) NOT NULL, image_url TEXT NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'original'
);
ALTER TABLE watches ALTER COLUMN price TYPE NUMERIC(16, 2);
ALTER TABLE watches ADD COLUMN IF NOT EXISTS stock_quantity INTEGER NOT NULL DEFAULT 20 CHECK (stock_quantity >= 0);
ALTER TABLE watches ADD COLUMN IF NOT EXISTS sale_price NUMERIC(16,2);
ALTER TABLE watches ADD COLUMN IF NOT EXISTS sale_starts_at TIMESTAMPTZ;
ALTER TABLE watches ADD COLUMN IF NOT EXISTS sale_ends_at TIMESTAMPTZ;
ALTER TABLE watches ADD COLUMN IF NOT EXISTS sku VARCHAR(100);
CREATE UNIQUE INDEX IF NOT EXISTS watches_sku_idx ON watches(sku) WHERE sku IS NOT NULL;
ALTER TABLE watches ADD COLUMN IF NOT EXISTS features TEXT NOT NULL DEFAULT '';
ALTER TABLE watches ADD COLUMN IF NOT EXISTS meta_title VARCHAR(160);
ALTER TABLE watches ADD COLUMN IF NOT EXISTS meta_description VARCHAR(320);
ALTER TABLE watches ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE watches ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE OR REPLACE FUNCTION watch_update_timestamp() RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = CURRENT_TIMESTAMP; RETURN NEW; END; $$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS watches_updated_timestamp ON watches;
CREATE TRIGGER watches_updated_timestamp BEFORE UPDATE ON watches FOR EACH ROW EXECUTE FUNCTION watch_update_timestamp();

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), mobile VARCHAR(20) UNIQUE NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user', created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  password_hash TEXT, password_salt TEXT
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_salt TEXT;

CREATE TABLE IF NOT EXISTS otps (
  mobile VARCHAR(20) PRIMARY KEY, code VARCHAR(10) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);
ALTER TABLE otps ADD COLUMN IF NOT EXISTS code_hash TEXT;
ALTER TABLE otps ADD COLUMN IF NOT EXISTS salt TEXT;
ALTER TABLE otps ADD COLUMN IF NOT EXISTS attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE otps ADD COLUMN IF NOT EXISTS requested_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE TABLE IF NOT EXISTS sessions (
  token_hash CHAR(64) PRIMARY KEY, user_id UUID NOT NULL REFERENCES users(id),
  expires_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES users(id),
  idempotency_key UUID NOT NULL, request_hash CHAR(64) NOT NULL,
  items JSONB NOT NULL, customer JSONB NOT NULL, total NUMERIC(16,2) NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'IRT', status VARCHAR(30) NOT NULL DEFAULT 'pending_payment',
  lang VARCHAR(2) NOT NULL DEFAULT 'en', payment_authority TEXT UNIQUE,
  payment_url TEXT, payment_ref_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(user_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS orders_user_idx ON orders(user_id,created_at DESC);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_review BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS subtotal NUMERIC(16,0);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount NUMERIC(16,0) NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping NUMERIC(16,0) NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_code TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_state VARCHAR(20) NOT NULL DEFAULT 'none';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS inventory_state VARCHAR(20) NOT NULL DEFAULT 'none';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS refund_due NUMERIC(16,0) NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS refund_status VARCHAR(20) NOT NULL DEFAULT 'none';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS refund_reference TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS refund_completed_at TIMESTAMPTZ;
UPDATE orders SET subtotal=total WHERE subtotal IS NULL;
UPDATE orders SET paid_at=created_at WHERE payment_ref_id IS NOT NULL AND paid_at IS NULL;

CREATE TABLE IF NOT EXISTS payment_attempts (
  authority TEXT PRIMARY KEY, order_id UUID NOT NULL REFERENCES orders(id),
  payment_url TEXT NOT NULL, amount NUMERIC(16,2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending', ref_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS payment_attempts_order_idx ON payment_attempts(order_id);
INSERT INTO payment_attempts(authority,order_id,payment_url,amount,status,ref_id)
SELECT payment_authority,id,COALESCE(payment_url,''),total,
  CASE WHEN payment_ref_id IS NULL THEN 'pending' ELSE 'paid' END,payment_ref_id
FROM orders WHERE payment_authority IS NOT NULL ON CONFLICT(authority) DO NOTHING;

CREATE TABLE IF NOT EXISTS concierge_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name VARCHAR(150) NOT NULL,
  email VARCHAR(254) NOT NULL, model VARCHAR(255) NOT NULL DEFAULT '',
  message TEXT NOT NULL, lang VARCHAR(2) NOT NULL DEFAULT 'en',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS newsletter_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), email VARCHAR(254) UNIQUE NOT NULL,
  lang VARCHAR(2) NOT NULL DEFAULT 'en', created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP);

CREATE TABLE IF NOT EXISTS watch_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), watch_id UUID NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
  sku VARCHAR(100) NOT NULL UNIQUE, label VARCHAR(150) NOT NULL, color VARCHAR(100),
  price NUMERIC(16,2) NOT NULL CHECK (price > 0),
  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0)
);
CREATE INDEX IF NOT EXISTS watch_variants_watch_idx ON watch_variants(watch_id);

CREATE TABLE IF NOT EXISTS wishlist_items (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  watch_id UUID NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), PRIMARY KEY(user_id,watch_id)
);

CREATE TABLE IF NOT EXISTS stock_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  watch_id UUID NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES watch_variants(id) ON DELETE CASCADE,
  notification_enqueued_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS stock_alerts_pending_idx ON stock_alerts(user_id,watch_id,COALESCE(variant_id,'00000000-0000-0000-0000-000000000000'::uuid)) WHERE notification_enqueued_at IS NULL;

CREATE TABLE IF NOT EXISTS store_settings (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK(id), shipping_cost NUMERIC(16,0) NOT NULL DEFAULT 0
);
INSERT INTO store_settings(id) VALUES(TRUE) ON CONFLICT(id) DO NOTHING;
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS hero_style VARCHAR(20) NOT NULL DEFAULT 'ariwatch';
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS storefront_config JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE store_settings ALTER COLUMN hero_style SET DEFAULT 'ariwatch';
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname='store_settings_hero_style_check' AND conrelid='store_settings'::regclass) THEN
    ALTER TABLE store_settings DROP CONSTRAINT store_settings_hero_style_check;
  END IF;
  ALTER TABLE store_settings ADD CONSTRAINT store_settings_hero_style_check CHECK(hero_style IN ('watch-photos','classic-clock','ariwatch'));
  IF NOT EXISTS (SELECT 1 FROM schema_migrations WHERE name='default_ariwatch_hero_v1') THEN
    UPDATE store_settings SET hero_style='ariwatch' WHERE id=TRUE;
    INSERT INTO schema_migrations(name) VALUES('default_ariwatch_hero_v1');
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS discount_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), code VARCHAR(40) UNIQUE NOT NULL,
  type VARCHAR(20) NOT NULL CHECK(type IN ('percentage','fixed')), value NUMERIC(16,2) NOT NULL,
  minimum_amount NUMERIC(16,0) NOT NULL DEFAULT 0, maximum_amount NUMERIC(16,0), maximum_discount NUMERIC(16,0),
  starts_at TIMESTAMPTZ NOT NULL, ends_at TIMESTAMPTZ NOT NULL, enabled BOOLEAN NOT NULL DEFAULT TRUE,
  usage_limit INTEGER, used_count INTEGER NOT NULL DEFAULT 0, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notification_outbox (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), kind TEXT NOT NULL, recipient TEXT NOT NULL,
  payload JSONB NOT NULL, dedupe_key TEXT UNIQUE NOT NULL, status VARCHAR(20) NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0, last_error TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), sent_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS blog_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), lang VARCHAR(2) NOT NULL CHECK(lang IN ('en','fa')),
  title VARCHAR(160) NOT NULL, slug VARCHAR(180) NOT NULL, excerpt VARCHAR(320) NOT NULL,
  blocks JSONB NOT NULL, status VARCHAR(12) NOT NULL CHECK(status IN ('draft','published')),
  author_id UUID REFERENCES users(id), published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(lang,slug)
);
CREATE INDEX IF NOT EXISTS blog_public_idx ON blog_articles(lang,status,published_at DESC);

CREATE TABLE IF NOT EXISTS blog_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), article_id UUID NOT NULL REFERENCES blog_articles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id), name VARCHAR(100) NOT NULL, body VARCHAR(2000) NOT NULL,
  status VARCHAR(12) NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS blog_comments_article_idx ON blog_comments(article_id,status,created_at);

CREATE TABLE IF NOT EXISTS catalog_imports (
  id UUID PRIMARY KEY, user_id UUID NOT NULL REFERENCES users(id), rows JSONB NOT NULL,
  images JSONB NOT NULL, errors JSONB NOT NULL, result JSONB,
  expires_at TIMESTAMPTZ NOT NULL, confirmed_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS catalog_imports_expiry_idx ON catalog_imports(expires_at);

CREATE TABLE IF NOT EXISTS integration_runs (
  provider TEXT PRIMARY KEY, status TEXT NOT NULL, last_success_at TIMESTAMPTZ,
  last_attempt_at TIMESTAMPTZ, last_error TEXT
);
CREATE TABLE IF NOT EXISTS social_posts (
  id TEXT PRIMARY KEY, caption TEXT NOT NULL, permalink TEXT NOT NULL,
  image_url TEXT, published_at TIMESTAMPTZ NOT NULL, synced_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS competitive_prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), watch_id UUID NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
  source TEXT NOT NULL, url TEXT NOT NULL, price_toman NUMERIC(16,0) NOT NULL,
  observed_at TIMESTAMPTZ NOT NULL, UNIQUE(watch_id,source,url)
);
CREATE TABLE IF NOT EXISTS marketplace_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), watch_id UUID NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES watch_variants(id) ON DELETE CASCADE, external_id BIGINT NOT NULL UNIQUE,
  UNIQUE(watch_id,variant_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS mapping_base_unique ON marketplace_mappings(watch_id) WHERE variant_id IS NULL;
CREATE TABLE IF NOT EXISTS telegram_updates (
  update_id BIGINT PRIMARY KEY, processed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Mirror only known, unchanged demo images. Other catalog and customer fields stay intact.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM schema_migrations WHERE name='local_demo_images_v1') THEN
    WITH images(name,original_url,local_url) AS (VALUES
      ('Patek Philippe Nautilus 5711','https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-3.jpg'),
      ('Audemars Piguet Royal Oak','https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&q=80&w=800','/resourses/photo-1523170335258-f5ed11844a49.jpg'),
      ('Rolex Daytona Cosmograph','https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&q=80&w=800','/resourses/photo-1547996160-81dfa63595aa.jpg'),
      ('Cartier Santos de Cartier','https://images.unsplash.com/photo-1614164185128-e4ec99c436d7?auto=format&fit=crop&q=80&w=800','/resourses/photo-1614164185128-e4ec99c436d7.jpg'),
      ('A. Lange & Söhne Lange 1','https://images.unsplash.com/photo-1508656937041-edbe9e178f8f?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-1.jpg'),
      ('Rolex Submariner Date','https://images.unsplash.com/photo-1585123334904-845d60e97b29?auto=format&fit=crop&q=80&w=800','/resourses/photo-1585123334904-845d60e97b29.jpg'),
      ('Omega Speedmaster Moonwatch','https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&q=80&w=800','/resourses/photo-1522312346375-d1a52e2b99b3.jpg'),
      ('Rolex Datejust 36','https://images.unsplash.com/photo-1612817159949-195b6eb9e31a?auto=format&fit=crop&q=80&w=800','/resourses/photo-1612817159949-195b6eb9e31a.jpg'),
      ('Cartier Tank Must','https://images.unsplash.com/photo-1587836374828-cb4387df3eb7?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-2.jpg'),
      ('Patek Philippe Aquanaut 5167A','https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&q=80&w=800','/resourses/photo-1524592094714-0f0654e20314.jpg'),
      ('Rolex GMT-Master II','https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-3.jpg'),
      ('Audemars Piguet Royal Oak Offshore','https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&q=80&w=800','/resourses/photo-1523170335258-f5ed11844a49.jpg'),
      ('Omega Seamaster Diver 300M','https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&q=80&w=800','/resourses/photo-1547996160-81dfa63595aa.jpg'),
      ('Cartier Ballon Bleu','https://images.unsplash.com/photo-1614164185128-e4ec99c436d7?auto=format&fit=crop&q=80&w=800','/resourses/photo-1614164185128-e4ec99c436d7.jpg'),
      ('IWC Portugieser Chronograph','https://images.unsplash.com/photo-1508656937041-edbe9e178f8f?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-1.jpg'),
      ('Tudor Black Bay Fifty-Eight','https://images.unsplash.com/photo-1585123334904-845d60e97b29?auto=format&fit=crop&q=80&w=800','/resourses/photo-1585123334904-845d60e97b29.jpg'),
      ('Panerai Luminor Marina','https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&q=80&w=800','/resourses/photo-1522312346375-d1a52e2b99b3.jpg'),
      ('Vacheron Constantin Overseas','https://images.unsplash.com/photo-1612817159949-195b6eb9e31a?auto=format&fit=crop&q=80&w=800','/resourses/photo-1612817159949-195b6eb9e31a.jpg'),
      ('Jaeger-LeCoultre Reverso','https://images.unsplash.com/photo-1587836374828-cb4387df3eb7?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-2.jpg'),
      ('Breitling Navitimer','https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&q=80&w=800','/resourses/photo-1524592094714-0f0654e20314.jpg'),
      ('TAG Heuer Monaco','https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-3.jpg'),
      ('Hublot Big Bang','https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&q=80&w=800','/resourses/photo-1523170335258-f5ed11844a49.jpg'),
      ('Zenith El Primero','https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&q=80&w=800','/resourses/photo-1547996160-81dfa63595aa.jpg'),
      ('Blancpain Fifty Fathoms','https://images.unsplash.com/photo-1614164185128-e4ec99c436d7?auto=format&fit=crop&q=80&w=800','/resourses/photo-1614164185128-e4ec99c436d7.jpg'),
      ('Rolex GMT-Master II Batman','https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-3.jpg'),
      ('Rolex Day-Date 40','https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&q=80&w=800','/resourses/photo-1523170335258-f5ed11844a49.jpg'),
      ('Rolex Yacht-Master 42','https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&q=80&w=800','/resourses/photo-1547996160-81dfa63595aa.jpg'),
      ('Rolex Explorer II','https://images.unsplash.com/photo-1614164185128-e4ec99c436d7?auto=format&fit=crop&q=80&w=800','/resourses/photo-1614164185128-e4ec99c436d7.jpg'),
      ('Rolex Milgauss','https://images.unsplash.com/photo-1508656937041-edbe9e178f8f?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-1.jpg'),
      ('Rolex Sky-Dweller','https://images.unsplash.com/photo-1585123334904-845d60e97b29?auto=format&fit=crop&q=80&w=800','/resourses/photo-1585123334904-845d60e97b29.jpg'),
      ('Patek Philippe Calatrava','https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&q=80&w=800','/resourses/photo-1522312346375-d1a52e2b99b3.jpg'),
      ('Patek Philippe Grand Complications','https://images.unsplash.com/photo-1612817159949-195b6eb9e31a?auto=format&fit=crop&q=80&w=800','/resourses/photo-1612817159949-195b6eb9e31a.jpg'),
      ('Audemars Piguet Royal Oak Concept','https://images.unsplash.com/photo-1587836374828-cb4387df3eb7?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-2.jpg'),
      ('Audemars Piguet Millenary','https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&q=80&w=800','/resourses/photo-1524592094714-0f0654e20314.jpg'),
      ('Richard Mille RM 11-03','https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-3.jpg'),
      ('Richard Mille RM 67-02','https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&q=80&w=800','/resourses/photo-1523170335258-f5ed11844a49.jpg'),
      ('Richard Mille RM 055','https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&q=80&w=800','/resourses/photo-1547996160-81dfa63595aa.jpg'),
      ('Omega Seamaster Aqua Terra','https://images.unsplash.com/photo-1614164185128-e4ec99c436d7?auto=format&fit=crop&q=80&w=800','/resourses/photo-1614164185128-e4ec99c436d7.jpg'),
      ('Omega Speedmaster Dark Side','https://images.unsplash.com/photo-1508656937041-edbe9e178f8f?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-1.jpg'),
      ('Omega Constellation','https://images.unsplash.com/photo-1585123334904-845d60e97b29?auto=format&fit=crop&q=80&w=800','/resourses/photo-1585123334904-845d60e97b29.jpg'),
      ('Cartier Panthère de Cartier','https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&q=80&w=800','/resourses/photo-1522312346375-d1a52e2b99b3.jpg'),
      ('Cartier Pasha de Cartier','https://images.unsplash.com/photo-1612817159949-195b6eb9e31a?auto=format&fit=crop&q=80&w=800','/resourses/photo-1612817159949-195b6eb9e31a.jpg'),
      ('Cartier Crash','https://images.unsplash.com/photo-1587836374828-cb4387df3eb7?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-2.jpg'),
      ('Tudor Pelagos','https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&q=80&w=800','/resourses/photo-1524592094714-0f0654e20314.jpg'),
      ('Tudor Black Bay GMT','https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-3.jpg'),
      ('IWC Big Pilot','https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&q=80&w=800','/resourses/photo-1523170335258-f5ed11844a49.jpg'),
      ('IWC Portofino','https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&q=80&w=800','/resourses/photo-1547996160-81dfa63595aa.jpg'),
      ('Breitling Superocean','https://images.unsplash.com/photo-1614164185128-e4ec99c436d7?auto=format&fit=crop&q=80&w=800','/resourses/photo-1614164185128-e4ec99c436d7.jpg'),
      ('Breitling Chronomat','https://images.unsplash.com/photo-1508656937041-edbe9e178f8f?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-1.jpg'),
      ('Jaeger-LeCoultre Master Ultra Thin','https://images.unsplash.com/photo-1585123334904-845d60e97b29?auto=format&fit=crop&q=80&w=800','/resourses/photo-1585123334904-845d60e97b29.jpg'),
      ('Jaeger-LeCoultre Polaris','https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&q=80&w=800','/resourses/photo-1522312346375-d1a52e2b99b3.jpg'),
      ('Grand Seiko Snowflake','https://images.unsplash.com/photo-1612817159949-195b6eb9e31a?auto=format&fit=crop&q=80&w=800','/resourses/photo-1612817159949-195b6eb9e31a.jpg'),
      ('Grand Seiko White Birch','https://images.unsplash.com/photo-1587836374828-cb4387df3eb7?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-2.jpg'),
      ('Hublot Classic Fusion','https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&q=80&w=800','/resourses/photo-1524592094714-0f0654e20314.jpg'),
      ('Hublot Spirit of Big Bang','https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-3.jpg'),
      ('Vacheron Constantin Patrimony','https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&q=80&w=800','/resourses/photo-1523170335258-f5ed11844a49.jpg'),
      ('Vacheron Constantin Historiques','https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&q=80&w=800','/resourses/photo-1547996160-81dfa63595aa.jpg'),
      ('A. Lange & Söhne Zeitwerk','https://images.unsplash.com/photo-1614164185128-e4ec99c436d7?auto=format&fit=crop&q=80&w=800','/resourses/photo-1614164185128-e4ec99c436d7.jpg'),
      ('A. Lange & Söhne Saxonia','https://images.unsplash.com/photo-1508656937041-edbe9e178f8f?auto=format&fit=crop&q=80&w=800','/resourses/lifestyle-watch-1.jpg'),
      ('Ulysse Nardin Freak','https://images.unsplash.com/photo-1585123334904-845d60e97b29?auto=format&fit=crop&q=80&w=800','/resourses/photo-1585123334904-845d60e97b29.jpg')
    )
    UPDATE watches SET image_url=images.local_url FROM images
      WHERE watches.name=images.name AND watches.image_url=images.original_url;
    INSERT INTO schema_migrations(name) VALUES('local_demo_images_v1');
  END IF;
END
$$;
