-- Custom SQL migration file, put your code below! --
-- Trigram ops for the tag-query GIN indexes (0038): gin_trgm_ops does not
-- exist without this extension.
CREATE EXTENSION IF NOT EXISTS "pg_trgm";