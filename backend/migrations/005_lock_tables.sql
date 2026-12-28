-- Supabase can offer every table through a public API. This keeps the answers private even if that's on.
-- The backend owns the tables, so it isn't affected.
alter table prompts enable row level security;
alter table answers enable row level security;
alter table answer_keys enable row level security;
alter table runs enable row level security;
alter table guesses enable row level security;
alter table migrations enable row level security;
