ALTER TABLE watches ADD COLUMN IF NOT EXISTS status VARCHAR(12) NOT NULL DEFAULT 'published';
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'watches_status_check' AND conrelid = 'watches'::regclass) THEN
    ALTER TABLE watches ADD CONSTRAINT watches_status_check CHECK (status IN ('draft', 'published'));
  END IF;
END
$$;
ALTER TABLE watches ALTER COLUMN price DROP NOT NULL;
ALTER TABLE watches ALTER COLUMN image_url SET DEFAULT '';
CREATE INDEX IF NOT EXISTS watches_status_idx ON watches(status);
