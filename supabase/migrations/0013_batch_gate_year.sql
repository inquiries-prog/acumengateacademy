-- ===========================================================================
-- 0013 GATE year on batches (December 2026)
--
-- Each branch now runs batches for more than one GATE exam - e.g. GATE 2028
-- and GATE 2029, each as a classroom and a live online batch. This column
-- holds the exam year a batch prepares for ("2028"); the course page groups
-- batches into year tabs by it. Blank means no particular year.
--
-- Safe to run more than once.
-- ===========================================================================

alter table batches add column if not exists gate_year text not null default '';
