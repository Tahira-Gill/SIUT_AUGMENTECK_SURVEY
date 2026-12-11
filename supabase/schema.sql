-- ═════════════════════════════════════════════════════════════════
--  SIUT × Augmentec review: database setup
--  Run once in Supabase: SQL Editor → New query → paste all → Run
--
--  Creates:
--    1. augmentec_response   Q1, answered by the Augmentec team
--    2. siut_feedback        Q2, answered by SIUT committees/departments
--    3. augmentec_integrations_flat   one row per integration (for export)
--    4. siut_feedback_points          one row per SIUT point (for export)
--
--  Access: anyone with a form link can fill in the survey;
--          only YOU can see the results on the dashboard.
--
--  Safe to run on an existing project: it only creates new objects,
--  and is safe to re-run.
--
--  ▶ ONE EDIT BEFORE RUNNING: put your email in step 3
--    (search for YOUR_EMAIL_HERE)
-- ═════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;


-- ─────────────────────────────────────────────────────────────────
-- 1. Q1: Augmentec team: integrations and data migration
-- ─────────────────────────────────────────────────────────────────
create table if not exists public.augmentec_response (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),

  -- Who is answering
  respondent_name  text not null,
  designation      text not null,
  email            text,
  response_date    date default current_date,

  -- Section A: planned integrations
  -- Array of: { "system", "scope", "standard", "flow", "timing", "go_live" (YYYY-MM), "notes" }
  integrations     jsonb not null default '[]'::jsonb,
  a1_failure_handling   text not null,   -- failed messages, alerts, monitoring
  a2_lab_analysers      text,            -- analysers already interfaced; licence costs
  a3_reference_site     text,            -- live hospital in Pakistan; visit possible?

  -- Section B: data migration and validation
  b1_legacy_sources     text not null,   -- systems, years, all vs active records
  b2_mapping_dedup      text not null,   -- mapping, cleansing, MR/CNIC de-duplication
  b3_validation         text not null,   -- validation + acceptance criteria
  b4_cutover            text not null
    check (b4_cutover in ('Big-bang','Phased by department','Phased by module','Parallel run')),
  b4_rollback_plan      text,            -- parallel run length, rollback
  b5_downtime           text,            -- go-live downtime; ICU/OR/ER procedures
  b6_legacy_access      text,            -- access to non-migrated data
  b7_data_ownership     text not null,   -- ownership; export format at exit

  constraint integrations_is_array check (jsonb_typeof(integrations) = 'array')
);

comment on table public.augmentec_response is
  'Q1: Integrations and data migration, answered by the Augmentec team';


-- ─────────────────────────────────────────────────────────────────
-- 2. Q2: SIUT committees and departments: working with Augmentec
-- ─────────────────────────────────────────────────────────────────
create table if not exists public.siut_feedback (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),

  department       text not null,
  department_other text,                 -- filled when department = 'Other'
  role             text
    check (role in ('Committee member','Head of department / section head',
                    'Manager / supervisor','Staff member / end user')),
  readiness_understanding text check (readiness_understanding in ('Good','Partial','Limited')),
  readiness_involvement   text check (readiness_involvement   in ('Good','Partial','Limited')),
  readiness_confidence    text check (readiness_confidence    in ('Good','Partial','Limited')),
  respondent_name  text,                 -- optional

  -- Arrays of: { "rank": 1-5, "text": "...", "area": "..." or null }
  working_well     jsonb not null,
  not_working      jsonb not null,

  overall_rating   smallint check (overall_rating between 1 and 5),  -- optional
  fix_first        text,                                             -- optional

  constraint working_well_1_to_5 check (jsonb_typeof(working_well) = 'array'
    and jsonb_array_length(working_well) between 1 and 5),
  constraint not_working_1_to_5  check (jsonb_typeof(not_working) = 'array'
    and jsonb_array_length(not_working) between 1 and 5)
);

comment on table public.siut_feedback is
  'Q2: Working with Augmentec, top 5 working well / not working, answered by SIUT';


-- ─────────────────────────────────────────────────────────────────
-- 3. Dashboard owner: ONLY this email can see the results
-- ─────────────────────────────────────────────────────────────────
create table if not exists public.survey_admins (
  email text primary key
);

delete from public.survey_admins;                       -- keep only the email below
insert into public.survey_admins (email)
values ('cts.siut@gmail.com'), ('tahiratariqgill@gmail.com');                    -- ◀◀ CHANGE THIS TO YOUR EMAIL

create or replace function public.is_survey_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.survey_admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;


-- ─────────────────────────────────────────────────────────────────
-- 4. Security
--    • Surveys: ANYONE with the link can fill them in (no login)
--    • Results: ONLY you (the email above), after logging in
--    • No one can edit or delete answers through the app
--      (delete test rows yourself in Supabase → Table Editor)
-- ─────────────────────────────────────────────────────────────────
alter table public.augmentec_response enable row level security;
alter table public.siut_feedback      enable row level security;
alter table public.survey_admins      enable row level security;   -- no policies = locked

grant insert on public.augmentec_response, public.siut_feedback to anon, authenticated;
grant select on public.augmentec_response, public.siut_feedback to authenticated;

drop policy if exists "submit q1"  on public.augmentec_response;
drop policy if exists "read q1"    on public.augmentec_response;
drop policy if exists "delete q1"  on public.augmentec_response;
drop policy if exists "submit q2"  on public.siut_feedback;
drop policy if exists "read q2"    on public.siut_feedback;
drop policy if exists "delete q2"  on public.siut_feedback;

create policy "submit q1" on public.augmentec_response
  for insert to anon, authenticated with check (true);
create policy "read q1"   on public.augmentec_response
  for select to authenticated using (public.is_survey_admin());

create policy "submit q2" on public.siut_feedback
  for insert to anon, authenticated with check (true);
create policy "read q2"   on public.siut_feedback
  for select to authenticated using (public.is_survey_admin());


-- ─────────────────────────────────────────────────────────────────
-- 5. Handy views for export (same rule: only you can read them)
-- ─────────────────────────────────────────────────────────────────

-- One row per integration listed by Augmentec
create or replace view public.augmentec_integrations_flat
with (security_invoker = true) as
select r.id            as response_id,
       r.created_at,
       r.respondent_name,
       i ->> 'system'   as system,
       i ->> 'scope'    as scope,
       i ->> 'standard' as standard,
       i ->> 'flow'     as data_flow,
       i ->> 'timing'   as timing,
       i ->> 'go_live'  as target_go_live,
       i ->> 'notes'    as notes,
       (coalesce(i ->> 'go_live','') = '' and coalesce(i ->> 'scope','') <> 'Not planned')
                        as missing_go_live
from public.augmentec_response r
cross join lateral jsonb_array_elements(r.integrations) i;

-- One row per point raised by SIUT departments
create or replace view public.siut_feedback_points
with (security_invoker = true) as
select f.id as response_id, f.created_at,
       case when f.department = 'Other' then f.department_other else f.department end as department,
       f.role, 'Working well' as type,
       (p ->> 'rank')::int as rank, p ->> 'area' as area, p ->> 'text' as point
from public.siut_feedback f cross join lateral jsonb_array_elements(f.working_well) p
union all
select f.id, f.created_at,
       case when f.department = 'Other' then f.department_other else f.department end,
       f.role, 'Not working',
       (p ->> 'rank')::int, p ->> 'area', p ->> 'text'
from public.siut_feedback f cross join lateral jsonb_array_elements(f.not_working) p;

grant select on public.augmentec_integrations_flat, public.siut_feedback_points to authenticated;


-- ─────────────────────────────────────────────────────────────────
-- Done. Quick check: this should list the 4 objects created.
-- ─────────────────────────────────────────────────────────────────
select table_name, table_type
from information_schema.tables
where table_schema = 'public'
  and table_name in ('augmentec_response','siut_feedback',
                     'augmentec_integrations_flat','siut_feedback_points')
order by table_name;
