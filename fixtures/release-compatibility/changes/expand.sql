-- Add the new column beside the old one and copy the values across.
ALTER TABLE release_demo.titles ADD COLUMN display_name text;
UPDATE release_demo.titles SET display_name = name;
ALTER TABLE release_demo.titles ALTER COLUMN display_name SET NOT NULL;
