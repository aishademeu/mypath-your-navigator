-- Keep the relocatable pg_trgm extension outside the public API schema.
-- The database search_path already includes the extensions schema.
ALTER EXTENSION pg_trgm SET SCHEMA extensions;
