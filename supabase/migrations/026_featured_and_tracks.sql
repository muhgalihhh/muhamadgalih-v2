-- ============================================================
-- Featured projects, and the three tracks (Code / Design / Data)
-- that project categories belong to
-- ============================================================

ALTER TABLE projects ADD COLUMN IF NOT EXISTS featured boolean NOT NULL DEFAULT false;
ALTER TABLE project_categories ADD COLUMN IF NOT EXISTS track text NOT NULL DEFAULT 'design' CHECK (track IN ('code', 'design', 'data'));

UPDATE project_categories SET track = 'code' WHERE slug = 'software';
UPDATE project_categories SET track = 'data' WHERE slug = 'machine_learning';
