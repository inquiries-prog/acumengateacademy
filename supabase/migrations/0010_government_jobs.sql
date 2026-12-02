-- ===========================================================================
-- 0010 Government jobs (December 2026)
--
-- The homepage's third "Our Courses" card became "Government Jobs" (GPSC,
-- SSC JE, RRB JE). Its button can now open the Government jobs section of the
-- Courses page, so course_cards.action gains a 'govt_jobs' value.
--
-- The SSC JE and RRB JE course pages themselves need no schema change: they
-- are courses with category 'gpsc' (the value predates them; on screen the
-- group is "Government jobs"). Add them with `npm run add-govt-courses`.
--
-- Safe to run more than once.
-- ===========================================================================

alter table course_cards drop constraint if exists course_cards_action_check;
alter table course_cards add constraint course_cards_action_check
  check (action in ('batches_offline', 'batches_online', 'govt_jobs', 'enquiry'));
