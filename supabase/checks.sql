-- Run ONLY as database owner in a disposable local PostgreSQL/PGlite database.
-- For plain PostgreSQL, bootstrap BEFORE applying schema.sql (twice):
--   create role anon; create role authenticated;
--   create schema auth; grant usage on schema auth to anon, authenticated;
--   create table auth.users (id uuid primary key);
--   create function auth.uid() returns uuid language sql stable as $$
--     select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
-- All fixtures and simulated roles below are rolled back.
begin;
insert into auth.users (id) values
  ('00000000-0000-4000-8000-000000000001'), ('00000000-0000-4000-8000-000000000002')
on conflict (id) do nothing;
insert into public.profiles (id, full_name, roll_no, show_roll_no_publicly) values
  ('00000000-0000-4000-8000-000000000001', 'Ada One', 'PRIVATE-001', false),
  ('00000000-0000-4000-8000-000000000002', 'Grace Two', 'PUBLIC-002', true);

do $$
declare
  rel text;
  rpc text;
  api_role text;
begin
  if (select array_agg(attname::text order by attnum) from pg_attribute
      where attrelid = 'public.leaderboard_entries'::regclass and attnum > 0 and not attisdropped)
    is distinct from array['user_id', 'display_name', 'avatar_url', 'roll_no', 'programme', 'mode', 'source',
      'score', 'total', 'percentage', 'fallback_questions', 'achieved_at']
  then raise exception 'public projection changed or contains private fields'; end if;

  foreach rel in array array['public.mock_attempts', 'public.learning_attempts', 'public.learning_items', 'public.learning_rollups', 'public.learner_profiles'] loop
    if not (select relrowsecurity from pg_class where oid = rel::regclass)
      or not has_table_privilege('authenticated', rel, 'select')
      or has_any_column_privilege('authenticated', rel, 'insert,update,references')
      or has_table_privilege('authenticated', rel, 'delete,truncate,trigger')
      or has_any_column_privilege('anon', rel, 'select,insert,update,references')
      or has_table_privilege('anon', rel, 'delete,truncate,trigger')
    then raise exception 'incorrect API grants on %', rel; end if;
  end loop;
  foreach rpc in array array['public.submit_mock_attempt(uuid,jsonb)', 'public.get_learning_snapshot(uuid)', 'public.ingest_learning_batch(uuid,jsonb,jsonb)'] loop
    if not has_function_privilege('authenticated', rpc, 'execute') or has_function_privilege('anon', rpc, 'execute')
      or not exists (select 1 from pg_proc where oid = rpc::regprocedure and prosecdef and 'search_path=""' = any(proconfig))
    then raise exception 'incorrect execute grants or definer path on %', rpc; end if;
  end loop;
  foreach api_role in array array['anon', 'authenticated'] loop
    if not has_table_privilege(api_role, 'public.leaderboard_entries', 'select')
      or has_any_column_privilege(api_role, 'public.leaderboard_entries', 'insert,update,references')
      or has_table_privilege(api_role, 'public.leaderboard_entries', 'delete,truncate,trigger')
    then raise exception '% has incorrect leaderboard access', api_role; end if;
    foreach rel in array array['public.site_events', 'public.feedback_reports'] loop
      if has_any_column_privilege(api_role, rel, 'select,update,references')
        or has_column_privilege(api_role, rel, 'created_at', 'insert')
        or has_table_privilege(api_role, rel, 'delete,truncate,trigger')
      then raise exception '% has excessive access to %', api_role, rel; end if;
    end loop;
    if to_regclass('nsct_retired.mock_attempts') is not null then
      if has_schema_privilege(api_role, 'nsct_retired', 'usage')
        or has_any_column_privilege(api_role, 'nsct_retired.mock_attempts', 'select,insert,update,references')
        or not exists (select 1 from pg_class where oid = 'nsct_retired.mock_attempts'::regclass and relrowsecurity and relforcerowsecurity)
        or exists (select 1 from pg_policies where schemaname = 'nsct_retired' and tablename = 'mock_attempts')
      then raise exception '% can reach retired history', api_role; end if;
    end if;
  end loop;
end $$;

-- A pre-existing high score must not be published or consume a current quota.
insert into public.mock_attempts (
  user_id, client_attempt_id, mode, source, programme, score, total, percentage,
  core_questions, domain_questions, fallback_questions, started_at, finished_at, schema_version, created_at
) values (
  '00000000-0000-4000-8000-000000000001', 'private', 'mini_20', 'bank', 'Private programme', 20, 20, 100,
  15, 5, 0, '2026-11-01T10:00:00Z', '2026-11-01T10:10:00Z', 1, clock_timestamp() - interval '2 hours'
);
set local checks.mini = '{
  "client_attempt_id":"mini-one","mode":"mini_20","source":"bank","programme":"BS Computer Science",
  "score":17,"total":20,"percentage":85,"core_questions":17,"domain_questions":3,"fallback_questions":2,
  "fallback_reason":"Two core replacements","strongest_course":"CORE01","weakest_course":null,
  "started_at":"2026-12-01T10:00:00Z","finished_at":"2026-12-01T10:00:30Z","schema_version":1
}';

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
do $$
declare
  learner constant uuid := auth.uid();
  other_learner constant uuid := '00000000-0000-4000-8000-000000000002';
  mini constant jsonb := current_setting('checks.mini')::jsonb;
  full_paper constant jsonb := mini || '{
    "client_attempt_id":"full-one","mode":"full","source":"ai","score":41,"total":60,"percentage":68.33,
    "core_questions":45,"domain_questions":15,"fallback_questions":0,"fallback_reason":null
  }';
  receipt jsonb;
  bad record;
begin
  begin
    perform public.submit_mock_attempt(other_learner, mini);
    raise exception 'accepted a submission for another user';
  exception when raise_exception then
    if sqlerrm <> 'not authorized' then raise; end if;
  end;
  begin
    insert into public.mock_attempts (user_id) values (learner);
    raise exception 'direct mock insert succeeded';
  exception when insufficient_privilege then null;
  end;
  for bad in select * from (values
    ('missing field', mini - 'weakest_course', 'P0001'),
    ('private fields', mini || '{"answers":[1],"leaderboard_eligible":true}', 'P0001'),
    ('numeric string', mini || '{"score":"17"}', 'P0001'),
    ('null score', mini || '{"score":null}', 'P0001'),
    ('fractional score', mini || '{"score":17.1}', '22P02'),
    ('wrong optional type', mini || '{"weakest_course":["x"]}', 'P0001'),
    ('oversized envelope', mini || jsonb_build_object('programme', repeat('x', 8193)), 'P0001'),
    ('empty ID', mini || '{"client_attempt_id":" "}', '23514'),
    ('long ID', mini || jsonb_build_object('client_attempt_id', repeat('x',129)), '23514'),
    ('unknown version', mini || '{"schema_version":2}', '23514'),
    ('mode', mini || '{"mode":"practice"}', '23514'),
    ('source', mini || '{"source":"starter"}', '23514'),
    ('programme', mini || jsonb_build_object('programme', repeat('x',101)), '23514'),
    ('reason', mini || jsonb_build_object('fallback_reason', repeat('x',301)), '23514'),
    ('course', mini || jsonb_build_object('strongest_course', repeat('x',101)), '23514'),
    ('score too low', mini || '{"score":-1}', '23514'),
    ('score too high', mini || '{"score":21}', '23514'),
    ('percentage too high', mini || '{"percentage":101}', '23514'),
    ('percentage too low', mini || '{"percentage":-1}', '23514'),
    ('wrong ratio', mini || '{"percentage":86}', '23514'),
    ('unrounded ratio', full_paper || '{"percentage":68.333}', '23514'),
    ('short duration', mini || '{"finished_at":"2026-12-01T10:00:29.999Z"}', 'P0001'),
    ('reversed dates', mini || '{"finished_at":"2026-12-01T09:00:00Z"}', 'P0001'),
    ('infinite date', mini || '{"finished_at":"infinity"}', 'P0001'),
    ('mini size', full_paper || '{"mode":"mini_20"}', '23514'),
    ('mini split', mini || '{"core_questions":14,"domain_questions":6,"fallback_questions":0}', '23514'),
    ('unaccounted replacement', mini || '{"fallback_questions":1}', '23514'),
    ('negative replacements', mini || '{"core_questions":14,"domain_questions":6,"fallback_questions":-1}', '23514'),
    ('AI replacements', mini || '{"source":"ai"}', '23514'),
    ('full below minimum', full_paper || '{"total":49,"score":0,"percentage":0,"core_questions":37,"domain_questions":12}', '23514'),
    ('full above maximum', full_paper || '{"total":71,"score":0,"percentage":0,"core_questions":53,"domain_questions":18}', '23514'),
    ('bad composition', full_paper || '{"domain_questions":16}', '23514')
  ) as cases(label, payload, expected) loop
    begin
      perform public.submit_mock_attempt(learner, bad.payload);
    exception when raise_exception or invalid_text_representation or check_violation then
      if sqlstate = bad.expected then continue; end if;
      raise;
    end;
    raise exception 'accepted invalid mock: %', bad.label;
  end loop;

  receipt := public.submit_mock_attempt(learner, mini);
  if receipt->>'attempt_id' is null or receipt->>'achieved_at' is null
    or not (receipt @> '{"client_attempt_id":"mini-one","mode":"mini_20","score":17,"total":20,"percentage":85}')
    or receipt - array['attempt_id','client_attempt_id','mode','score','total','percentage','achieved_at'] <> '{}'
    or public.submit_mock_attempt(learner, mini || '{"finished_at":"2026-12-01T10:00:01Z"}') is distinct from receipt
  then raise exception 'receipt exposes private data or retry changed the original'; end if;
  perform public.submit_mock_attempt(learner, full_paper);
  perform public.submit_mock_attempt(learner, full_paper || '{
    "client_attempt_id":"lower","source":"bank","total":50,"score":0,"percentage":0,
    "core_questions":50,"domain_questions":0,"fallback_questions":12,"fallback_reason":"Core replacements"
  }');
  perform public.submit_mock_attempt(learner, full_paper || '{
    "client_attempt_id":"upper","total":70,"score":30,"percentage":42.86,"core_questions":53,"domain_questions":17
  }');
  -- Simulate a queued upload without any wall-clock waits between RPCs.
  for i in 5..10 loop
    perform public.submit_mock_attempt(learner, mini || jsonb_build_object('client_attempt_id', 'queued-' || i, 'score', i, 'percentage', i * 5));
  end loop;
  begin
    perform public.submit_mock_attempt(learner, full_paper || '{"client_attempt_id":"eleventh"}');
    raise exception 'hourly limit bypassed';
  exception when raise_exception then
    if sqlerrm <> 'maximum 10 mock submissions per hour' then raise; end if;
  end;
  if public.submit_mock_attempt(learner, mini) is distinct from receipt
    or (select count(*) from public.mock_attempts where leaderboard_eligible) <> 10
    or (select count(*) from public.mock_attempts) <> 11
    or public.get_learning_snapshot(learner) is distinct from '{"attempt_ids":[],"rollups":[]}'::jsonb
  then raise exception 'quota, private history, idempotency or learning separation failed'; end if;
end $$;

do $$
declare
  learner constant uuid := '00000000-0000-4000-8000-000000000001';
  other_learner constant uuid := '00000000-0000-4000-8000-000000000002';
  attempt jsonb := '{
    "client_attempt_id":"practice-one","mode":"practice","source":"bank","course_id":"CORE01",
    "programme":"BS Computer Science","is_adaptive":true,"imported":true,"import_batch_id":"batch-one",
    "started_at":"2026-12-01T10:00:00Z","finished_at":"2026-12-01T10:30:00Z"
  }';
  item constant jsonb := '{
    "question_id":"q1","course_id":"CORE01","section":"I","programme":"BS Computer Science",
    "bloom_level":"Apply","competency":"Logic","clo_code":"CLO1","difficulty_estimate":"medium",
    "is_artifact_review":false,"correct":true,"response_ms":800,"review_rating":null,"answer_sequence":1
  }';
  bank_items constant jsonb := jsonb_build_array(item || '{"review_rating":2}', item || '{"question_id":"q2","correct":false}');
  first_id uuid;
  snapshot jsonb;
  bad record;
begin
  first_id := public.ingest_learning_batch(learner, attempt, bank_items);
  perform public.ingest_learning_batch(learner, attempt || '{
    "client_attempt_id":"practice-two","mode":"ai","source":"ai",
    "started_at":"2026-12-15T10:00:00Z","finished_at":"2026-12-15T10:30:00Z"
  }', jsonb_build_array(
    item || '{"question_id":"q3","is_artifact_review":true,"review_rating":3}',
    item || '{"question_id":"q4","correct":false,"review_rating":0}',
    item || '{"question_id":"q5","review_rating":1.0}'
  ));
  if first_id is null or public.ingest_learning_batch(learner, attempt, bank_items) is distinct from first_id then
    raise exception 'retry did not return the original attempt';
  end if;
  if (select count(*) from public.learning_attempts where imported and import_batch_id = 'batch-one') <> 2
    or not exists (select 1 from public.learning_attempts where client_attempt_id = 'practice-two'
      and question_count = 3 and correct_count = 2 and percentage = 66.67)
  then raise exception 'shared import batch lost an attempt or produced an incorrect percentage'; end if;
  if (select jsonb_agg(jsonb_build_array(question_id, is_artifact_review, review_rating) order by question_id) from public.learning_items)
    is distinct from '[["q1",false,2],["q2",false,null],["q3",true,3],["q4",false,0],["q5",false,1]]'::jsonb
  then raise exception 'stored first-answer tags or ratings differ from the input'; end if;

  -- The first two answers are exactly one 14-day half-life older than the last three.
  if (select count(*) from public.learning_rollups where (dimension_type, dimension_key) in (
      ('course','CORE01'), ('competency','CORE01:Logic'), ('bloom','CORE01:Apply'),
      ('clo','CORE01:CLO1'), ('programme_section','BS Computer Science:I')
    ) and difficulty_bucket = 'medium' and attempted_count = 5 and correct_count = 3 and percentage = 60
      and weighted_attempts = 4 and weighted_correct = 2.5
      and last_seen_at = '2026-12-15T10:30:00Z' and last_correct_at = '2026-12-15T10:30:00Z') <> 5
  then raise exception 'stored rollup keys, counts, weights, percentages or timestamps are incorrect'; end if;

  snapshot := public.get_learning_snapshot(learner);
  if snapshot->'attempt_ids' is distinct from '["practice-one","practice-two"]'::jsonb
    or jsonb_array_length(snapshot->'rollups') is distinct from 5
    or not (snapshot->'rollups' @> '[{"dimension_type":"course","dimension_key":"CORE01","difficulty_bucket":"medium","attempted_count":5,"correct_count":3,"percentage":60}]')
  then raise exception 'owner snapshot does not reflect stored practice'; end if;

  -- Start with an otherwise valid new submission; match the RPC error, not a later constraint or privilege error.
  attempt := attempt || '{"client_attempt_id":"negative-case"}';
  for bad in select * from (values
    ('wrong owner', other_learner, attempt, bank_items, 'not authorized'),
    ('null owner', null::uuid, attempt, bank_items, 'not authorized'),
    ('mock mode', learner, attempt || '{"mode":"mock"}', bank_items, 'invalid learning envelope values'),
    ('mock marker', learner, attempt || '{"course_id":"\tMOCK\n"}', bank_items, 'invalid learning envelope values'),
    ('missing import id', learner, attempt || '{"import_batch_id":null}', bank_items, 'invalid learning envelope values'),
    ('empty import id', learner, attempt || '{"import_batch_id":""}', bank_items, 'invalid learning envelope values'),
    ('nonfinite learning time', learner, attempt || '{"finished_at":"infinity"}', bank_items, 'invalid learning envelope values'),
    ('empty items', learner, attempt, '[]'::jsonb, 'invalid learning batch size'),
    ('too many items', learner, attempt, (select jsonb_agg(item) from generate_series(1,101)), 'invalid learning batch size'),
    ('large items', learner, attempt, jsonb_build_array(item || jsonb_build_object('clo_code', repeat('x',131073))), 'invalid learning items'),
    ('large envelope', learner, attempt || jsonb_build_object('course_id', repeat('x',4097)), bank_items, 'invalid learning envelope'),
    ('fractional duration', learner, attempt, jsonb_build_array(item || '{"response_ms":1.5}'), 'ineligible learning evidence'),
    ('review mode', learner, attempt || '{"mode":"review"}', bank_items, 'invalid learning envelope values'),
    ('review source', learner, attempt || '{"source":"review"}', bank_items, 'invalid learning envelope values'),
    ('mock envelope', learner, attempt || '{"course_id":" mOcK "}', bank_items, 'invalid learning envelope values'),
    ('extra attempt field', learner, attempt || '{"result_summary":"private"}', bank_items, 'invalid learning envelope'),
    ('missing attempt field', learner, attempt - 'imported', bank_items, 'invalid learning envelope'),
    ('mock item', learner, attempt, jsonb_build_array(item || '{"course_id":" mOcK "}'), 'ineligible learning evidence'),
    ('second answer', learner, attempt, jsonb_build_array(item || '{"answer_sequence":2}'), 'ineligible learning evidence'),
    ('duplicate first answer', learner, attempt, jsonb_build_array(item, item), 'duplicate first-attempt question'),
    ('extra item field', learner, attempt, jsonb_build_array(item || '{"chosen_index":1}'), 'invalid learning item fields'),
    ('missing item field', learner, attempt, jsonb_build_array(item - 'review_rating'), 'invalid learning item fields'),
    ('nonboolean tag', learner, attempt, jsonb_build_array(item || '{"is_artifact_review":"true"}'), 'invalid learning item types'),
    ('nonnumeric rating', learner, attempt, jsonb_build_array(item || '{"review_rating":"2"}'), 'invalid learning item types'),
    ('negative rating', learner, attempt, jsonb_build_array(item || '{"review_rating":-1}'), 'ineligible learning evidence'),
    ('large rating', learner, attempt, jsonb_build_array(item || '{"review_rating":4}'), 'ineligible learning evidence'),
    ('fractional rating', learner, attempt, jsonb_build_array(item || '{"review_rating":1.5}'), 'ineligible learning evidence')
  ) as cases(label, user_id, envelope, items, expected) loop
    begin
      perform public.ingest_learning_batch(bad.user_id, bad.envelope, bad.items);
    exception when raise_exception then
      if sqlerrm = bad.expected then continue; end if;
      raise;
    end;
    raise exception 'accepted invalid submission: %', bad.label;
  end loop;
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
do $$ begin
  if public.get_learning_snapshot('00000000-0000-4000-8000-000000000002') is distinct from '{"attempt_ids":[],"rollups":[]}'::jsonb then
    raise exception 'empty owner snapshot exposes another learner';
  end if;
  if exists (select 1 from public.learning_attempts) or exists (select 1 from public.learning_items)
    or exists (select 1 from public.learning_rollups) or exists (select 1 from public.learner_profiles)
    or exists (select 1 from public.mock_attempts) or exists (select 1 from public.profiles where id <> auth.uid())
  then raise exception 'another learner is visible through RLS'; end if;
  if exists (select 1 from public.leaderboard_entries where roll_no is not null)
    or (select count(*) from public.leaderboard_entries) <> 2
  then raise exception 'signed-in leaderboard exposes hidden roll or wrong number of results'; end if;
  -- Same client ID, independent user, quota and receipt.
  perform public.submit_mock_attempt(auth.uid(), current_setting('checks.mini')::jsonb || '{
    "score":20,"percentage":100,"core_questions":20,"domain_questions":0,"fallback_questions":5
  }');
  if (select count(*) from public.mock_attempts) <> 1 then raise exception 'mock IDs collided across users'; end if;
  begin
    perform public.get_learning_snapshot('00000000-0000-4000-8000-000000000001');
    raise exception 'cross-owner snapshot returned';
  exception when raise_exception then
    if sqlerrm <> 'not authorized' then raise; end if;
  end;
end $$;

insert into public.feedback_reports (user_id, category) values (auth.uid(), 'other');
insert into public.site_events (session_id, user_id, event_name, metadata)
select 'signed-in', auth.uid(), event_name, '{"source":"bank"}'::jsonb
from unnest(array['page_view','mock_started','mock_completed','card_shared','feedback_submitted','adaptive_practice_started']) event_name;
do $$
declare
  wrong_id uuid;
begin
  foreach wrong_id in array array[null::uuid, '00000000-0000-4000-8000-000000000001'::uuid] loop
    begin
      insert into public.feedback_reports (user_id, category) values (wrong_id, 'other');
      raise exception 'signed-in report accepted wrong or absent user';
    exception when insufficient_privilege then null;
    end;
    begin
      insert into public.site_events (session_id, user_id, event_name) values ('bad', wrong_id, 'page_view');
      raise exception 'signed-in event accepted wrong or absent user';
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;

reset role;
select set_config('request.jwt.claim.sub', '', true);
set local role anon;
insert into public.feedback_reports (user_id, category) values (null, 'other');
insert into public.site_events (session_id, user_id, event_name) values ('guest', null, 'page_view');
do $$
declare
  learner constant uuid := '00000000-0000-4000-8000-000000000001';
  bad record;
begin
  if (select count(*) from public.leaderboard_entries) <> 3
    or not exists (select 1 from public.leaderboard_entries where user_id = learner and mode = 'mini_20'
      and display_name = 'Ada One' and roll_no is null and score = 17 and percentage = 85 and fallback_questions = 2)
    or not exists (select 1 from public.leaderboard_entries where user_id = learner and mode = 'full'
      and source = 'ai' and score = 41 and percentage = 68.33 and roll_no is null)
    or not exists (select 1 from public.leaderboard_entries where user_id <> learner and mode = 'mini_20'
      and display_name = 'Grace Two' and roll_no = 'PUBLIC-002' and score = 20)
  then raise exception 'public best-per-mode ranking, eligibility or masking failed'; end if;
  begin
    perform 1 from public.mock_attempts;
    raise exception 'guest read the base table';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.submit_mock_attempt(learner, current_setting('checks.mini')::jsonb);
    raise exception 'guest invoked submission RPC';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.feedback_reports (user_id, category) values (learner, 'other');
    raise exception 'guest submitted identified report';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.site_events (session_id, user_id, event_name) values ('guest', learner, 'mock_started');
    raise exception 'guest submitted identified event';
  exception when insufficient_privilege then null;
  end;
  for bad in select * from (values
    ('unknown_event', '{}'::jsonb),
    ('page_view', '{"score":20}'::jsonb),
    ('card_shared', '{"source":"ai","roll_no":"private"}'::jsonb),
    ('mock_completed', '{"source":"secret"}'::jsonb),
    ('page_view', '[]'::jsonb),
    ('page_view', jsonb_build_object('source', repeat('x', 2049)))
  ) as cases(event_name, metadata) loop
    begin
      insert into public.site_events (session_id, user_id, event_name, metadata) values ('guest', null, bad.event_name, bad.metadata);
      raise exception 'accepted disallowed event or metadata: %', bad.event_name;
    exception when check_violation then null;
    end;
  end loop;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
update public.profiles set show_roll_no_publicly = false where id = auth.uid();
reset role;
do $$ begin
  if exists (select 1 from public.leaderboard_entries where roll_no is not null) then
    raise exception 'roll number remained visible after opt-out';
  end if;
  if (select count(*) from public.site_events where session_id in ('signed-in','guest')) <> 7 then
    raise exception 'unexpected accepted event count';
  end if;
end $$;
rollback;

-- Manual migration check (another empty disposable DB): create an arbitrary
-- public.mock_attempts with a PK, a sentinel row and FORCE RLS before schema.sql.
-- Run schema.sql twice. Verify the sentinel remains in nsct_retired.mock_attempts,
-- with zero rows in the new table and view. Reapply after a real RPC submission;
-- its receipt, private history, eligibility and all learning rows must survive.
-- Manual concurrency check (two disposable PostgreSQL sessions, same auth.uid()):
-- leave session A's tenth valid RPC uncommitted. In B call the same ID: it should
-- wait, then return A's receipt on commit. With a distinct ID B must instead hit
-- the hourly limit. Set a fixture's created_at back >1 hour and retry the new ID;
-- it should succeed. Never change production timestamps or use production JWTs.
