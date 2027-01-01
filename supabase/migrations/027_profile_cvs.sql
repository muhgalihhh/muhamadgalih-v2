-- ============================================================
-- Several CVs to choose from: [{ "label", "url", "track" }], in the order they are shown.
-- cv_url stays and always holds the first one.
-- ============================================================

ALTER TABLE profile ADD COLUMN IF NOT EXISTS cvs jsonb NOT NULL DEFAULT '[]'::jsonb;
