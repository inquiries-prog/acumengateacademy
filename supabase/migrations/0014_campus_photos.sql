-- ===========================================================================
-- 0014 Inside Acumen photos (December 2026)
--
-- The classroom photos on the homepage, edited at /admin/c/campus-photos:
-- photo, words, order, and what the red marker circles. Positions are
-- percentages of the photo; the arrow is worked out from them in code.
--
-- The table starts empty. The six current photos are added the first time the
-- admin screen is opened; until then the site shows the ones in
-- src/lib/defaults.ts.
--
-- Safe to run more than once.
-- ===========================================================================

create table if not exists campus_photos (
  slug        text primary key,
  image_url   text not null default '',
  title       text not null default '',
  caption     text not null default '',
  alt_text    text not null default '',
  note        text not null default '',
  show_marker boolean not null default true,
  circle_x    double precision not null default 50,
  circle_y    double precision not null default 50,
  circle_w    double precision not null default 15,
  circle_h    double precision not null default 20,
  note_x      double precision not null default 50,
  note_y      double precision not null default 20,
  visible     boolean not null default true,
  sort_order  integer not null default 0
);

alter table campus_photos enable row level security;
drop policy if exists "public read campus_photos" on campus_photos;
create policy "public read campus_photos" on campus_photos for select using (true);
