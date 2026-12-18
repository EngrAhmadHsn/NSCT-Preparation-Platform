-- Run as the database owner; the static app uses only the public key.

set local search_path = '';

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (length(full_name) between 1 and 100),
  avatar_url text check (avatar_url is null or length(avatar_url) <= 500),
  roll_no text check (roll_no is null or length(roll_no) <= 40),
  show_roll_no_publicly boolean not null default true,
  programme text check (programme is null or length(programme) <= 100),
  updated_at timestamptz not null default now()
);

create table if not exists public.learning_attempts (
  attempt_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  client_attempt_id text not null check (length(client_attempt_id) between 1 and 128),
  mode text not null check (mode in ('practice', 'ai', 'review')),
  source text not null check (source in ('bank', 'ai', 'starter', 'review')),
  course_id text check (course_id is null or length(course_id) <= 64),
  programme text check (programme is null or length(programme) <= 100),
  is_adaptive boolean not null default false,
  started_at timestamptz not null,
  finished_at timestamptz not null,
  question_count integer not null check (question_count > 0 and question_count <= 100),
  correct_count integer not null check (correct_count >= 0 and correct_count <= question_count),
  percentage numeric(5,2) not null check (percentage between 0 and 100),
  imported boolean not null default false,
  import_batch_id text check (import_batch_id is null or length(import_batch_id) <= 128),
  schema_version integer not null default 1 check (schema_version > 0),
  created_at timestamptz not null default now(),
  unique (user_id, client_attempt_id),
  check (finished_at >= started_at)
);

create table if not exists public.learning_items (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.learning_attempts(attempt_id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id text not null check (length(question_id) between 1 and 128),
  course_id text not null check (length(course_id) between 1 and 64),
  section text not null default 'unknown' check (section in ('I', 'II', 'unknown')),
  programme text check (programme is null or length(programme) <= 100),
  bloom_level text not null default 'unknown' check (length(bloom_level) <= 80),
  competency text not null default 'unknown' check (length(competency) <= 160),
  clo_code text not null default 'unknown' check (length(clo_code) <= 80),
  difficulty_estimate text not null default 'unknown' check (difficulty_estimate in ('easy', 'medium', 'hard', 'unknown')),
  is_artifact_review boolean not null default false,
  correct boolean not null,
  chosen_index integer check (chosen_index is null or chosen_index between 0 and 3),
  response_ms integer check (response_ms is null or response_ms >= 0),
  review_rating integer check (review_rating is null or review_rating between 0 and 3),
  answer_sequence integer not null default 1 check (answer_sequence >= 1),
  created_at timestamptz not null default now(),
  unique (attempt_id, question_id, answer_sequence)
);

create table if not exists public.learning_rollups (
  user_id uuid not null references public.profiles(id) on delete cascade,
  dimension_type text not null check (dimension_type in ('course', 'competency', 'bloom', 'clo', 'programme_section')),
  dimension_key text not null check (length(dimension_key) between 1 and 180),
  difficulty_bucket text not null check (difficulty_bucket in ('easy', 'medium', 'hard', 'unknown')),
  attempted_count integer not null default 0 check (attempted_count >= 0),
  correct_count integer not null default 0 check (correct_count >= 0 and correct_count <= attempted_count),
  percentage numeric(5,2) not null default 0 check (percentage between 0 and 100),
  weighted_attempts double precision not null default 0 check (weighted_attempts >= 0),
  weighted_correct double precision not null default 0 check (weighted_correct >= 0 and weighted_correct <= weighted_attempts),
  last_seen_at timestamptz not null default now(),
  last_correct_at timestamptz,
  primary key (user_id, dimension_type, dimension_key, difficulty_bucket)
);

create table if not exists public.learner_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  readiness_band text not null default 'developing' check (readiness_band in ('developing', 'building', 'ready')),
  confidence numeric(4,3) not null default 0 check (confidence between 0 and 1),
  recommended_difficulty text not null default 'unknown' check (recommended_difficulty in ('easy', 'medium', 'hard', 'unknown')),
  weak_dimensions jsonb not null default '[]'::jsonb,
  strong_dimensions jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.feedback_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  category text not null check (category in ('wrong_answer', 'broken_ui', 'too_easy_or_out_of_scope', 'other')),
  course_code text check (course_code is null or length(course_code) <= 32),
  question_id text check (question_id is null or length(question_id) <= 128),
  question_preview text check (question_preview is null or length(question_preview) <= 160),
  page_url text check (page_url is null or length(page_url) <= 300),
  notes text check (notes is null or length(notes) <= 1000),
  device_info text check (device_info is null or length(device_info) <= 200),
  created_at timestamptz not null default now()
);

create table if not exists public.site_events (
  id uuid primary key default gen_random_uuid(),
  session_id text not null check (length(session_id) between 1 and 64),
  user_id uuid references auth.users(id) on delete set null,
  event_name text not null,
  metadata jsonb not null default '{}'::jsonb,
  path text check (path is null or length(path) <= 200),
  created_at timestamptz not null default now()
);

-- Retired installations may have an arbitrary old table, including its original
-- indexes and constraints. Keep that relation intact, outside the API schema.
-- The named v1 constraint distinguishes this migration's table on subsequent runs.
do $$
declare
  v_policy record;
begin
  if pg_catalog.to_regclass('public.mock_attempts') is not null and not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = pg_catalog.to_regclass('public.mock_attempts') and conname = 'mock_attempts_rpc_v1'
  ) then
    create schema if not exists nsct_retired;
    revoke all on schema nsct_retired from public, anon, authenticated;
    alter table public.mock_attempts enable row level security;
    alter table public.mock_attempts force row level security;
    for v_policy in
      select policyname from pg_catalog.pg_policies
      where schemaname = 'public' and tablename = 'mock_attempts'
    loop
      execute pg_catalog.format('drop policy %I on public.mock_attempts', v_policy.policyname);
    end loop;
    revoke all on table public.mock_attempts from public, anon, authenticated;
    alter table public.mock_attempts set schema nsct_retired;
  end if;
end;
$$;

create table if not exists public.mock_attempts (
  attempt_id uuid primary key default pg_catalog.gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  client_attempt_id text not null check (length(client_attempt_id) between 1 and 128 and client_attempt_id ~ '[^[:space:]]'),
  mode text not null,
  source text not null check (source in ('ai', 'bank')),
  programme text not null check (length(programme) between 1 and 100 and programme ~ '[^[:space:]]'),
  score integer not null check (score between 0 and total),
  total integer not null,
  -- Do not coerce to numeric(5,2) before checking: 99.999 must not become 100.
  percentage numeric not null check (percentage between 0 and 100
    and percentage = pg_catalog.round(100.0 * score / nullif(total, 0), 2)),
  core_questions integer not null check (core_questions between 0 and total),
  domain_questions integer not null check (domain_questions between 0 and total),
  fallback_questions integer not null check (fallback_questions between 0 and core_questions),
  fallback_reason text check (length(fallback_reason) between 1 and 300),
  strongest_course text check (length(strongest_course) between 1 and 100),
  weakest_course text check (length(weakest_course) between 1 and 100),
  started_at timestamptz not null check (pg_catalog.isfinite(started_at)),
  finished_at timestamptz not null check (pg_catalog.isfinite(finished_at) and finished_at >= started_at),
  schema_version integer not null constraint mock_attempts_rpc_v1 check (schema_version = 1),
  created_at timestamptz not null default pg_catalog.clock_timestamp(),
  leaderboard_eligible boolean not null default false,
  unique (user_id, client_attempt_id),
  check ((mode = 'mini_20' and total = 20) or (mode = 'full' and total between 50 and 70)),
  -- Core includes replacements, not a third section. A mini starts at 15/5.
  check (core_questions + domain_questions = total
    and core_questions = pg_catalog.round(total * 0.75) + fallback_questions),
  check (source = 'bank' or fallback_questions = 0),
  check (finished_at - started_at >= interval '30 seconds')
);

create index if not exists mock_attempts_rate_idx on public.mock_attempts (user_id, created_at desc);
create index if not exists mock_attempts_best_idx on public.mock_attempts
  (user_id, mode, percentage desc, score desc, created_at, attempt_id) where leaderboard_eligible;

-- The view runs with its owner's read privileges; API roles never need broad base
-- access. Only the submission RPC opts rows in, never a backfill or migration.
create or replace view public.leaderboard_entries with (security_barrier = true, security_invoker = false) as
select distinct on (m.user_id, m.mode)
  m.user_id, p.full_name as display_name, p.avatar_url,
  case when p.show_roll_no_publicly then p.roll_no end as roll_no,
  m.programme, m.mode, m.source, m.score, m.total, m.percentage, m.fallback_questions,
  m.created_at as achieved_at
from public.mock_attempts as m
join public.profiles as p on p.id = m.user_id
where m.leaderboard_eligible
order by m.user_id, m.mode, m.percentage desc, m.score desc, m.created_at, m.attempt_id;

alter table public.mock_attempts enable row level security;
alter table public.mock_attempts no force row level security;

alter table public.profiles enable row level security;
alter table public.learning_attempts enable row level security;
alter table public.learning_items enable row level security;
alter table public.learning_rollups enable row level security;
alter table public.learner_profiles enable row level security;
alter table public.feedback_reports enable row level security;
alter table public.site_events enable row level security;

-- NOT VALID keeps historic rows intact while enforcing the contract on new writes.
alter table public.site_events drop constraint if exists site_events_event_name_check;
alter table public.site_events add constraint site_events_event_name_check
  check (event_name in ('page_view', 'mock_started', 'mock_completed', 'card_shared',
    'feedback_submitted', 'adaptive_practice_started')) not valid;
alter table public.site_events drop constraint if exists site_events_metadata_check;
alter table public.site_events drop constraint if exists site_events_metadata_allowed_check;
alter table public.site_events add constraint site_events_metadata_allowed_check check (
  pg_catalog.jsonb_typeof(metadata) = 'object'
  and metadata - 'source' = '{}'::jsonb
  and pg_catalog.octet_length(metadata::text) <= 2048
  and (
    not (metadata ? 'source')
    or metadata->'source' = 'null'::jsonb
    or metadata->>'source' in ('ai', 'bank', 'starter', 'review')
  )
) not valid;

alter table public.learning_attempts drop constraint if exists learning_attempts_percentage_consistent;
alter table public.learning_attempts add constraint learning_attempts_percentage_consistent
  check (percentage = pg_catalog.round(100.0 * correct_count / nullif(question_count, 0), 2)) not valid;
alter table public.learning_rollups drop constraint if exists learning_rollups_percentage_consistent;
alter table public.learning_rollups add constraint learning_rollups_percentage_consistent
  check (percentage = coalesce(pg_catalog.round(100.0 * correct_count / nullif(attempted_count, 0), 2), 0)) not valid;

do $$
declare
  v_policy record;
begin
  for v_policy in
    select schemaname, tablename, policyname
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename in ('profiles', 'mock_attempts', 'learning_attempts', 'learning_items', 'learning_rollups', 'learner_profiles', 'feedback_reports', 'site_events')
  loop
    execute pg_catalog.format('drop policy %I on %I.%I', v_policy.policyname, v_policy.schemaname, v_policy.tablename);
  end loop;
end;
$$;

create policy profiles_owner_select on public.profiles for select to authenticated using (auth.uid() = id);
create policy profiles_owner_insert on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy profiles_owner_update on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create policy mock_attempts_owner_select on public.mock_attempts for select to authenticated using (auth.uid() = user_id);
create policy learning_attempts_owner_select on public.learning_attempts for select to authenticated using (auth.uid() = user_id);
create policy learning_items_owner_select on public.learning_items for select to authenticated using (auth.uid() = user_id);
create policy learning_rollups_owner_select on public.learning_rollups for select to authenticated using (auth.uid() = user_id);
create policy learner_profiles_owner_select on public.learner_profiles for select to authenticated using (auth.uid() = user_id);

create policy feedback_insert_anon on public.feedback_reports for insert to anon
  with check (user_id is null and auth.uid() is null);
create policy feedback_insert_authenticated on public.feedback_reports for insert to authenticated
  with check (auth.uid() = user_id);
create policy events_insert_anon on public.site_events for insert to anon
  with check (user_id is null and auth.uid() is null);
create policy events_insert_authenticated on public.site_events for insert to authenticated
  with check (auth.uid() = user_id);

create or replace function public.submit_mock_attempt(p_user_id uuid, p_attempt jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_strings constant text[] := array['client_attempt_id', 'mode', 'source', 'programme', 'started_at', 'finished_at'];
  v_optional constant text[] := array['fallback_reason', 'strongest_course', 'weakest_course'];
  v_numbers constant text[] := array['score', 'total', 'percentage', 'core_questions', 'domain_questions', 'fallback_questions', 'schema_version'];
  v_fields constant text[] := v_strings || v_optional || v_numbers;
  v_input public.mock_attempts%rowtype;
  v_saved public.mock_attempts%rowtype;
  v_now timestamptz;
  v_count integer;
begin
  if p_user_id is null or auth.uid() is distinct from p_user_id then
    raise exception 'not authorized';
  end if;
  if pg_catalog.jsonb_typeof(p_attempt) is distinct from 'object'
    or pg_catalog.octet_length(p_attempt::text) > 8192
    or not (p_attempt ?& v_fields) or p_attempt - v_fields <> '{}'::jsonb
  then
    raise exception 'invalid mock envelope';
  end if;
  if exists (
    select 1 from pg_catalog.jsonb_each(p_attempt) as field(key, value)
    where (key = any(v_strings) and pg_catalog.jsonb_typeof(value) <> 'string')
      or (key = any(v_optional) and pg_catalog.jsonb_typeof(value) not in ('string', 'null'))
      or (key = any(v_numbers) and pg_catalog.jsonb_typeof(value) <> 'number')
  ) then
    raise exception 'invalid mock field types';
  end if;
  v_input := pg_catalog.jsonb_populate_record(null::public.mock_attempts, p_attempt);

  -- Serialize across modes and sources. A retry receives its original receipt
  -- before any duration or quota checks, even when the learner is at the limit.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text, 2));
  select * into v_saved from public.mock_attempts
  where user_id = p_user_id and client_attempt_id = v_input.client_attempt_id;
  if not found then
    if not pg_catalog.isfinite(v_input.started_at) or not pg_catalog.isfinite(v_input.finished_at)
      or v_input.finished_at - v_input.started_at < interval '30 seconds'
    then
      raise exception 'mock duration must be at least 30 seconds';
    end if;
    v_now := pg_catalog.clock_timestamp();
    select pg_catalog.count(*) into v_count from public.mock_attempts
    where user_id = p_user_id and created_at > v_now - interval '1 hour';
    if v_count >= 10 then
      raise exception 'maximum 10 mock submissions per hour';
    end if;

    insert into public.mock_attempts (
      user_id, client_attempt_id, mode, source, programme, score, total, percentage,
      core_questions, domain_questions, fallback_questions, fallback_reason,
      strongest_course, weakest_course, started_at, finished_at, schema_version,
      created_at, leaderboard_eligible
    ) values (
      p_user_id, v_input.client_attempt_id, v_input.mode, v_input.source, v_input.programme,
      v_input.score, v_input.total, v_input.percentage, v_input.core_questions,
      v_input.domain_questions, v_input.fallback_questions, v_input.fallback_reason,
      v_input.strongest_course, v_input.weakest_course, v_input.started_at, v_input.finished_at,
      v_input.schema_version, v_now, true
    ) returning * into v_saved;
  end if;
  return pg_catalog.jsonb_build_object(
    'attempt_id', v_saved.attempt_id, 'client_attempt_id', v_saved.client_attempt_id,
    'mode', v_saved.mode, 'score', v_saved.score, 'total', v_saved.total,
    'percentage', v_saved.percentage, 'achieved_at', v_saved.created_at
  );
end;
$$;

create or replace function public.ingest_learning_batch(p_user_id uuid, p_attempt jsonb, p_items jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempt_id uuid;
  v_existing uuid;
  v_client_id text;
  v_mode text;
  v_source text;
  v_course text;
  v_programme text;
  v_imported boolean;
  v_import_batch text;
  v_started timestamptz;
  v_finished timestamptz;
  v_count integer;
  v_correct integer;
  v_percentage numeric(5,2);
  v_item jsonb;
  v_difficulty text;
  v_correct_item boolean;
  v_competency text;
  v_bloom text;
  v_clo text;
  v_section text;
  v_item_programme text;
  v_dimension_type text;
  v_dimension_key text;
begin
  if p_user_id is null or auth.uid() is distinct from p_user_id then
    raise exception 'not authorized';
  end if;
  if pg_catalog.jsonb_typeof(p_attempt) is distinct from 'object'
    or pg_catalog.octet_length(p_attempt::text) > 4096
    or (p_attempt - array[
      'client_attempt_id', 'mode', 'source', 'course_id', 'programme', 'is_adaptive',
      'started_at', 'finished_at', 'imported', 'import_batch_id'
    ]::text[]) <> '{}'::jsonb
    or not (p_attempt ?& array[
      'client_attempt_id', 'mode', 'source', 'course_id', 'programme', 'is_adaptive',
      'started_at', 'finished_at', 'imported', 'import_batch_id'
    ]::text[])
  then
    raise exception 'invalid learning envelope';
  end if;
  if pg_catalog.jsonb_typeof(p_items) is distinct from 'array'
    or pg_catalog.octet_length(p_items::text) > 131072
  then
    raise exception 'invalid learning items';
  end if;
  v_count := pg_catalog.jsonb_array_length(p_items);
  if v_count < 1 or v_count > 100 then
    raise exception 'invalid learning batch size';
  end if;

  if pg_catalog.jsonb_typeof(p_attempt->'client_attempt_id') is distinct from 'string'
    or pg_catalog.jsonb_typeof(p_attempt->'mode') is distinct from 'string'
    or pg_catalog.jsonb_typeof(p_attempt->'source') is distinct from 'string'
    or pg_catalog.jsonb_typeof(p_attempt->'is_adaptive') is distinct from 'boolean'
    or pg_catalog.jsonb_typeof(p_attempt->'started_at') is distinct from 'string'
    or pg_catalog.jsonb_typeof(p_attempt->'finished_at') is distinct from 'string'
    or pg_catalog.jsonb_typeof(p_attempt->'imported') is distinct from 'boolean'
    or (p_attempt->'course_id' <> 'null'::jsonb and pg_catalog.jsonb_typeof(p_attempt->'course_id') is distinct from 'string')
    or (p_attempt->'programme' <> 'null'::jsonb and pg_catalog.jsonb_typeof(p_attempt->'programme') is distinct from 'string')
    or (p_attempt->'import_batch_id' <> 'null'::jsonb and pg_catalog.jsonb_typeof(p_attempt->'import_batch_id') is distinct from 'string')
  then
    raise exception 'invalid learning envelope types';
  end if;

  v_client_id := p_attempt->>'client_attempt_id';
  v_mode := p_attempt->>'mode';
  v_source := p_attempt->>'source';
  v_course := p_attempt->>'course_id';
  v_programme := p_attempt->>'programme';
  v_imported := (p_attempt->>'imported')::boolean;
  v_import_batch := p_attempt->>'import_batch_id';
  v_started := (p_attempt->>'started_at')::timestamptz;
  v_finished := (p_attempt->>'finished_at')::timestamptz;

  if pg_catalog.length(v_client_id) not between 1 and 128 or v_client_id !~ '[^[:space:]]'
    or v_mode not in ('practice', 'ai')
    or v_source not in ('bank', 'ai', 'starter')
    or pg_catalog.length(v_course) > 64 or v_course ~* '^[[:space:]]*(mock)?[[:space:]]*$'
    or pg_catalog.length(v_programme) > 100
    or pg_catalog.length(v_import_batch) > 128 or v_import_batch !~ '[^[:space:]]'
    or (v_imported and v_import_batch is null)
    or not pg_catalog.isfinite(v_started) or not pg_catalog.isfinite(v_finished)
    or v_finished < v_started
  then
    raise exception 'invalid learning envelope values';
  end if;

  for v_item in select value from pg_catalog.jsonb_array_elements(p_items)
  loop
    if pg_catalog.jsonb_typeof(v_item) is distinct from 'object'
      or (v_item - array[
        'question_id', 'course_id', 'section', 'programme', 'bloom_level', 'competency',
        'clo_code', 'difficulty_estimate', 'is_artifact_review', 'correct', 'response_ms',
        'review_rating', 'answer_sequence'
      ]::text[]) <> '{}'::jsonb
      or not (v_item ?& array[
        'question_id', 'course_id', 'section', 'programme', 'bloom_level', 'competency',
        'clo_code', 'difficulty_estimate', 'is_artifact_review', 'correct', 'response_ms',
        'review_rating', 'answer_sequence'
      ]::text[])
    then
      raise exception 'invalid learning item fields';
    end if;
    if pg_catalog.jsonb_typeof(v_item->'question_id') is distinct from 'string'
      or pg_catalog.jsonb_typeof(v_item->'course_id') is distinct from 'string'
      or pg_catalog.jsonb_typeof(v_item->'section') is distinct from 'string'
      or pg_catalog.jsonb_typeof(v_item->'bloom_level') is distinct from 'string'
      or pg_catalog.jsonb_typeof(v_item->'competency') is distinct from 'string'
      or pg_catalog.jsonb_typeof(v_item->'clo_code') is distinct from 'string'
      or pg_catalog.jsonb_typeof(v_item->'difficulty_estimate') is distinct from 'string'
      or pg_catalog.jsonb_typeof(v_item->'is_artifact_review') is distinct from 'boolean'
      or pg_catalog.jsonb_typeof(v_item->'correct') is distinct from 'boolean'
      or pg_catalog.jsonb_typeof(v_item->'answer_sequence') is distinct from 'number'
      or (v_item->'programme' <> 'null'::jsonb and pg_catalog.jsonb_typeof(v_item->'programme') is distinct from 'string')
      or (v_item->'response_ms' <> 'null'::jsonb and pg_catalog.jsonb_typeof(v_item->'response_ms') is distinct from 'number')
      or (v_item->'review_rating' <> 'null'::jsonb and pg_catalog.jsonb_typeof(v_item->'review_rating') is distinct from 'number')
    then
      raise exception 'invalid learning item types';
    end if;
    if pg_catalog.length(v_item->>'question_id') not between 1 and 128 or v_item->>'question_id' !~ '[^[:space:]]'
      or pg_catalog.length(v_item->>'course_id') not between 1 and 64
      or v_item->>'course_id' ~* '^[[:space:]]*(mock)?[[:space:]]*$'
      or v_item->>'section' not in ('I', 'II', 'unknown')
      or pg_catalog.length(v_item->>'programme') > 100
      or pg_catalog.length(v_item->>'bloom_level') > 80
      or pg_catalog.length(v_item->>'competency') > 160
      or pg_catalog.length(v_item->>'clo_code') > 80
      or pg_catalog.length(v_item->>'course_id') + pg_catalog.length(v_item->>'competency') + 1 > 180
      or v_item->>'difficulty_estimate' not in ('easy', 'medium', 'hard', 'unknown')
      or (v_item->>'review_rating')::numeric not in (0, 1, 2, 3)
      or v_item->>'answer_sequence' <> '1'
      or (v_item->>'response_ms')::numeric not between 0 and 2147483647
      or (v_item->>'response_ms')::numeric <> pg_catalog.trunc((v_item->>'response_ms')::numeric)
    then
      raise exception 'ineligible learning evidence';
    end if;
  end loop;

  if exists (
    select 1
    from pg_catalog.jsonb_array_elements(p_items) as item(value)
    group by value->>'question_id'
    having count(*) > 1
  ) then
    raise exception 'duplicate first-attempt question';
  end if;

  select pg_catalog.count(*) filter (where value->>'correct' = 'true')::integer
  into v_correct
  from pg_catalog.jsonb_array_elements(p_items);
  v_percentage := pg_catalog.round(100.0 * v_correct / v_count, 2);

  -- One import can contain many attempts. Only the owner's client attempt ID is
  -- an idempotency key; retrying it must never add items or rollups a second time.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text, 1));
  select attempt_id into v_existing
  from public.learning_attempts
  where user_id = p_user_id and client_attempt_id = v_client_id;
  if v_existing is not null then
    return v_existing;
  end if;

  insert into public.learning_attempts (
    user_id, client_attempt_id, mode, source, course_id, programme, is_adaptive,
    started_at, finished_at, question_count, correct_count, percentage, imported, import_batch_id
  ) values (
    p_user_id, v_client_id, v_mode, v_source, v_course, v_programme,
    (p_attempt->>'is_adaptive')::boolean, v_started, v_finished, v_count, v_correct,
    v_percentage, v_imported, v_import_batch
  ) returning attempt_id into v_attempt_id;

  for v_item in select value from pg_catalog.jsonb_array_elements(p_items)
  loop
    v_course := v_item->>'course_id';
    v_section := v_item->>'section';
    v_item_programme := v_item->>'programme';
    v_bloom := v_item->>'bloom_level';
    v_competency := v_item->>'competency';
    v_clo := v_item->>'clo_code';
    v_difficulty := v_item->>'difficulty_estimate';
    v_correct_item := (v_item->>'correct')::boolean;

    insert into public.learning_items (
      attempt_id, user_id, question_id, course_id, section, programme, bloom_level,
      competency, clo_code, difficulty_estimate, is_artifact_review, correct,
      response_ms, review_rating, answer_sequence
    ) values (
      v_attempt_id, p_user_id, v_item->>'question_id', v_course, v_section,
      v_item_programme, v_bloom, v_competency, v_clo, v_difficulty,
      (v_item->>'is_artifact_review')::boolean, v_correct_item,
      (v_item->>'response_ms')::numeric::integer, (v_item->>'review_rating')::numeric::integer, 1
    );

    for v_dimension_type, v_dimension_key in
      select dimensions.dimension_type, dimensions.dimension_key
      from (values
        ('course'::text, v_course),
        ('competency'::text, case when v_competency = 'unknown' then 'unknown' else v_course || ':' || v_competency end),
        ('bloom'::text, case when v_bloom = 'unknown' then 'unknown' else v_course || ':' || v_bloom end),
        ('clo'::text, case when v_clo = 'unknown' then 'unknown' else v_course || ':' || v_clo end),
        ('programme_section'::text, case when v_item_programme is null or v_section = 'unknown' then 'unknown' else v_item_programme || ':' || v_section end)
      ) as dimensions(dimension_type, dimension_key)
      where dimensions.dimension_key <> 'unknown'
    loop
      insert into public.learning_rollups (
        user_id, dimension_type, dimension_key, difficulty_bucket, attempted_count,
        correct_count, percentage, weighted_attempts, weighted_correct, last_seen_at, last_correct_at
      ) values (
        p_user_id, v_dimension_type, v_dimension_key, v_difficulty, 1,
        case when v_correct_item then 1 else 0 end,
        case when v_correct_item then 100 else 0 end,
        1, case when v_correct_item then 1 else 0 end,
        v_finished, case when v_correct_item then v_finished else null end
      )
      on conflict (user_id, dimension_type, dimension_key, difficulty_bucket) do update set
        attempted_count = public.learning_rollups.attempted_count + 1,
        correct_count = public.learning_rollups.correct_count + case when v_correct_item then 1 else 0 end,
        percentage = pg_catalog.round(100.0 * (public.learning_rollups.correct_count + excluded.correct_count)
          / (public.learning_rollups.attempted_count + 1), 2),
        weighted_attempts = public.learning_rollups.weighted_attempts
          * pg_catalog.power(2::double precision, -extract(epoch from (
            greatest(public.learning_rollups.last_seen_at, excluded.last_seen_at) - public.learning_rollups.last_seen_at
          )) / 86400.0 / 14.0)
          + excluded.weighted_attempts
          * pg_catalog.power(2::double precision, -extract(epoch from (
            greatest(public.learning_rollups.last_seen_at, excluded.last_seen_at) - excluded.last_seen_at
          )) / 86400.0 / 14.0),
        weighted_correct = public.learning_rollups.weighted_correct
          * pg_catalog.power(2::double precision, -extract(epoch from (
            greatest(public.learning_rollups.last_seen_at, excluded.last_seen_at) - public.learning_rollups.last_seen_at
          )) / 86400.0 / 14.0)
          + excluded.weighted_correct
          * pg_catalog.power(2::double precision, -extract(epoch from (
            greatest(public.learning_rollups.last_seen_at, excluded.last_seen_at) - excluded.last_seen_at
          )) / 86400.0 / 14.0),
        last_seen_at = greatest(public.learning_rollups.last_seen_at, excluded.last_seen_at),
        last_correct_at = case
          when v_correct_item then greatest(coalesce(public.learning_rollups.last_correct_at, excluded.last_correct_at), excluded.last_correct_at)
          else public.learning_rollups.last_correct_at
        end;
    end loop;
  end loop;

  with course_totals as (
    select
      coalesce(pg_catalog.sum(attempted_count), 0)::integer as attempted_count,
      coalesce(pg_catalog.sum(weighted_attempts), 0)::double precision as weighted_attempts,
      coalesce(pg_catalog.sum(weighted_correct), 0)::double precision as weighted_correct
    from public.learning_rollups
    where user_id = p_user_id and dimension_type = 'course'
  ),
  dimensions as (
    select
      dimension_type,
      dimension_key,
      pg_catalog.sum(attempted_count)::integer as attempted_count,
      pg_catalog.round(100.0 * pg_catalog.sum(correct_count) / nullif(pg_catalog.sum(attempted_count), 0), 2) as percentage
    from public.learning_rollups
    where user_id = p_user_id
    group by dimension_type, dimension_key
  )
  insert into public.learner_profiles (
    user_id, readiness_band, confidence, recommended_difficulty, weak_dimensions, strong_dimensions
  )
  select
    p_user_id,
    case
      when course_totals.attempted_count < 5 then 'developing'
      when course_totals.weighted_correct / nullif(course_totals.weighted_attempts, 0) < 0.55 then 'developing'
      when course_totals.weighted_correct / nullif(course_totals.weighted_attempts, 0) < 0.78 then 'building'
      else 'ready'
    end,
    case when course_totals.attempted_count < 5 then 0
      else least(1, course_totals.attempted_count::numeric / 15)::numeric(4,3)
    end,
    case
      when course_totals.attempted_count < 5 then 'unknown'
      when course_totals.weighted_correct / nullif(course_totals.weighted_attempts, 0) < 0.55 then 'easy'
      when course_totals.weighted_correct / nullif(course_totals.weighted_attempts, 0) < 0.78 then 'medium'
      else 'hard'
    end,
    coalesce((
      select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'type', dimension_type, 'key', dimension_key, 'percentage', percentage
      ) order by dimension_type, dimension_key)
      from dimensions
      where attempted_count >= 5 and percentage < 55
    ), '[]'::jsonb),
    coalesce((
      select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'type', dimension_type, 'key', dimension_key, 'percentage', percentage
      ) order by dimension_type, dimension_key)
      from dimensions
      where attempted_count >= 5 and percentage >= 78
    ), '[]'::jsonb)
  from course_totals
  on conflict (user_id) do update set
    readiness_band = excluded.readiness_band,
    confidence = excluded.confidence,
    recommended_difficulty = excluded.recommended_difficulty,
    weak_dimensions = excluded.weak_dimensions,
    strong_dimensions = excluded.strong_dimensions,
    updated_at = now();

  return v_attempt_id;
end;
$$;

create or replace function public.get_learning_snapshot(p_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_user_id is null or auth.uid() is distinct from p_user_id then
    raise exception 'not authorized';
  end if;
  return pg_catalog.jsonb_build_object(
    'rollups', coalesce((
      select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'dimension_type', dimension_type,
        'dimension_key', dimension_key,
        'difficulty_bucket', difficulty_bucket,
        'attempted_count', attempted_count,
        'correct_count', correct_count,
        'percentage', percentage,
        'weighted_attempts', weighted_attempts,
        'weighted_correct', weighted_correct,
        'last_seen_at', last_seen_at
      ) order by dimension_type, dimension_key, difficulty_bucket)
      from public.learning_rollups
      where user_id = p_user_id
    ), '[]'::jsonb),
    'attempt_ids', coalesce((
      select pg_catalog.jsonb_agg(client_attempt_id order by client_attempt_id)
      from public.learning_attempts
      where user_id = p_user_id
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on table public.mock_attempts, public.leaderboard_entries from public, anon, authenticated;
revoke all on table public.profiles, public.feedback_reports, public.site_events from public, anon, authenticated;
revoke all on table public.learning_attempts, public.learning_items, public.learning_rollups, public.learner_profiles from public, anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.mock_attempts to authenticated;
grant select on public.leaderboard_entries to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.learning_attempts, public.learning_items, public.learning_rollups, public.learner_profiles to authenticated;
grant insert (user_id, category, course_code, question_id, question_preview, page_url, notes, device_info)
  on public.feedback_reports to anon, authenticated;
grant insert (session_id, user_id, event_name, metadata, path) on public.site_events to anon, authenticated;

revoke all on function public.submit_mock_attempt(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.get_learning_snapshot(uuid) from public, anon, authenticated;
revoke all on function public.ingest_learning_batch(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.submit_mock_attempt(uuid, jsonb) to authenticated;
grant execute on function public.get_learning_snapshot(uuid) to authenticated;
grant execute on function public.ingest_learning_batch(uuid, jsonb, jsonb) to authenticated;

-- Run periodically on the project scheduler to keep free-tier event storage bounded:
-- delete from public.site_events where created_at < now() - interval '60 days';

notify pgrst, 'reload schema';
