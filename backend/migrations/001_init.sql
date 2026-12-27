create table prompts (
  id serial primary key,
  play_on date not null unique,
  text text not null,
  -- Only approved prompts are ever shown to players.
  status text not null default 'draft' check (status in ('draft', 'approved')),
  created_at timestamptz not null default now()
);

create table answers (
  id serial primary key,
  prompt_id int not null references prompts on delete cascade,
  name text not null,
  rarity text not null check (rarity in ('common', 'uncommon', 'rare')),
  familiarity double precision
);

-- Every spelling that counts as an answer, cleaned up by src/match.ts.
create table answer_keys (
  prompt_id int not null references prompts on delete cascade,
  key text not null,
  answer_id int not null references answers on delete cascade,
  primary key (prompt_id, key)
);

create table runs (
  id uuid primary key default gen_random_uuid(),
  prompt_id int not null references prompts,
  device_id text not null,
  counts boolean not null,
  started_at timestamptz,
  finished_at timestamptz,
  seconds double precision,
  created_at timestamptz not null default now()
);
create unique index one_counted_run_a_day on runs (prompt_id, device_id) where counts;
create index finished_runs on runs (prompt_id, seconds) where counts and finished_at is not null;

-- Everything players type, including misses, so we can improve the lists.
create table guesses (
  id serial primary key,
  run_id uuid not null references runs on delete cascade,
  text text not null,
  at double precision not null,
  result text not null check (result in ('accepted', 'repeat', 'unknown')),
  answer_id int references answers
);
create unique index one_log_per_answer on guesses (run_id, answer_id) where result = 'accepted';
