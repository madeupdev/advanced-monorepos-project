-- Remove the old column, once nothing reads or writes it any more.
ALTER TABLE release_demo.titles DROP COLUMN name;
