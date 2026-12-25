-- ===========================================================================
-- 0012 Homepage demo video (December 2026)
--
-- The homepage "Watch a demo class" tile used to show the first offline
-- batch's demo video. These two settings let the team pick a homepage video
-- of its own (admin -> Settings -> Homepage demo video). Left blank, the
-- homepage keeps using the first offline batch's video as before.
--
-- Safe to run more than once.
-- ===========================================================================

alter table site_settings add column if not exists home_demo_video_id    text not null default '';
alter table site_settings add column if not exists home_demo_video_start text not null default '0';
