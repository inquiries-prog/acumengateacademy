-- ===========================================================================
-- 0011 Concept Lab (December 2026)
--
-- The Concept Lab (/lab) is a set of interactive GATE simulators. The
-- simulators themselves are code; these tables hold what the team can change
-- without a developer:
--
--   concept_labs   the text, level, time and visibility of each lab, keyed by the lab's
--                  slug (the same slug as its page, /lab/<slug>). A lab with
--                  no row here uses the starting text in src/lib/labs.ts.
--   lab_leads      students who gave their name and phone number to unlock
--                  an extra inside a lab (lab report, exam mode, step-by-step
--                  solutions, fault lab). Server-only, like the other leads.
--
-- Safe to run more than once.
-- ===========================================================================

create table if not exists concept_labs (
  slug        text primary key,
  title       text not null default '',
  tagline     text not null default '',
  intro       text not null default '',
  is_new      boolean not null default false,
  visible     boolean not null default true,
  sort_order  integer not null default 0,
  updated_at  timestamptz not null default now()
);

-- Levels, time needed and GATE frequency (added before 0011 shipped; written
-- as "add column if not exists" so re-running is safe either way).
alter table concept_labs add column if not exists level     text    not null default '';
alter table concept_labs add column if not exists minutes   integer;
alter table concept_labs add column if not exists gate_note text    not null default '';

create table if not exists lab_leads (
  id                uuid primary key default gen_random_uuid(),
  full_name         text not null,
  phone             text not null,
  branch            text not null default '',
  lab               text not null default '',   -- lab slug
  unlocked          text not null default '',   -- which extra, e.g. 'lab-report'
  contacted         boolean not null default false,
  notes             text not null default '',
  -- WhatsApp confirmation outcome, as on the other lead tables (0009).
  confirmation_status     text not null default '',
  confirmation_message_id text not null default '',
  confirmation_error      text not null default '',
  confirmation_sent_at    timestamptz,
  created_at        timestamptz not null default now()
);

create index if not exists idx_lab_leads_created on lab_leads (created_at desc);

do $rls$
begin
  alter table concept_labs enable row level security;
  drop policy if exists "public read concept_labs" on concept_labs;
  create policy "public read concept_labs" on concept_labs for select using (true);

  -- A lead table: no policies, so only the server (service role) can touch it.
  alter table lab_leads enable row level security;
end
$rls$;
