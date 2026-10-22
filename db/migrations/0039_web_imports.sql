-- Bulk uploads are now processed by the web app as the uploader (src/lib/ingest/import-run.ts), so it must be able
-- to mark finished batches done. finish_imports only flips batches whose rows are all processed.
grant execute on function app.finish_imports() to authenticated;
