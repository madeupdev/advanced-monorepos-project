-- One step. Any API still reading "name" breaks as soon as this runs.
ALTER TABLE release_demo.titles RENAME COLUMN name TO display_name;
