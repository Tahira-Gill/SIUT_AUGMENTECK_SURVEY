-- ═════════════════════════════════════════════════════════════════
--  Update 2: matches the simple SIUT form (Department Readiness)
--  Run once in Supabase: SQL Editor → New query → paste all → Run
--  Safe to re-run. Keeps all existing answers.
-- ═════════════════════════════════════════════════════════════════

-- The new form has no "role" question
alter table public.siut_feedback alter column role drop not null;

-- 6. Department Readiness (Good / Partial / Limited)
alter table public.siut_feedback
  add column if not exists readiness_understanding text,
  add column if not exists readiness_involvement   text,
  add column if not exists readiness_confidence    text;

alter table public.siut_feedback drop constraint if exists readiness_values;
alter table public.siut_feedback add constraint readiness_values check (
      (readiness_understanding is null or readiness_understanding in ('Good','Partial','Limited'))
  and (readiness_involvement   is null or readiness_involvement   in ('Good','Partial','Limited'))
  and (readiness_confidence    is null or readiness_confidence    in ('Good','Partial','Limited'))
);

-- Check: should list the three new columns
select column_name from information_schema.columns
where table_schema = 'public' and table_name = 'siut_feedback'
  and column_name like 'readiness_%'
order by column_name;
