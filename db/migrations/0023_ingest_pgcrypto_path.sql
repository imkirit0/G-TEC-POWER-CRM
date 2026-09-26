-- Supabase installs pgcrypto in schema "extensions", not "public", so ingest_lead's digest() failed there
-- (42883) and every lead save returned "Something went wrong". A missing schema in search_path is ignored.
alter function app.ingest_lead(uuid, jsonb) set search_path = public, app, extensions, pg_temp;
