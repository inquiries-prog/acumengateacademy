-- ===========================================================================
-- 0015 Job board on News & Updates (December 2026)
--
-- Extra details on "PSU & Jobs" posts, which put them on the job board at
-- /news. A post with a blank job_org is an ordinary article.
--
--   job_branches  comma-separated codes: ME,CE,CSE,EE,EC,CH
--   job_level     degree | diploma | both | blank (not stated)
--   job_gate      yes | helps | no | blank (not stated)
--
-- Also fills in the nine notices already posted, from their own text. It never
-- overwrites details entered in the admin panel.
-- Safe to run more than once.
-- ===========================================================================

alter table news_posts add column if not exists job_org        text not null default '';
alter table news_posts add column if not exists job_posts      text not null default '';
alter table news_posts add column if not exists job_last_date  date;
alter table news_posts add column if not exists job_branches   text not null default '';
alter table news_posts add column if not exists job_level      text not null default '';
alter table news_posts add column if not exists job_gate       text not null default '';
alter table news_posts add column if not exists job_experience text not null default '';

update news_posts as p set
  job_org = v.org,
  job_posts = v.posts,
  job_last_date = v.last_date,
  job_branches = v.branches,
  job_level = v.level,
  job_gate = v.gate,
  job_experience = v.experience
from (values
  ('bel-recruitment-2026-25-trainee-engineer-i-vacancies-under-hlsscb-sbu', 'BEL', '25', date '2027-01-06', 'CSE,EE,EC', 'degree', 'no', ''),
  ('nlc-india-recruitment-2026-junior-engineer-trainee-electrical-notification-eligi', 'NLC India', '74', null::date, 'EE', 'diploma', 'no', ''),
  ('madras-fertilizers-limited-mfl-recruitment-2026-32-supervisory-cadre-vacancies-a', 'Madras Fertilizers', '32', date '2027-01-12', '', 'degree', '', '2+ years'),
  ('ucil-recruitment-2026-146-internship-openings-under-the-pm-internship-scheme', 'UCIL internship', '146', date '2027-01-07', 'ME,CE,EE,CH', 'diploma', '', ''),
  ('rcf-ltd-recruitment-2026-50-operator-chemical-trainee-vacancies-including-backlo', 'RCF', '50', date '2027-01-06', 'CH', 'diploma', 'no', ''),
  ('barc-oces-dgfs-2027-recruitment-scientific-officer', 'BARC', '', date '2027-01-12', 'ME,CE,CSE,EE,EC,CH', 'degree', 'helps', ''),
  ('cspgcl-apprenticeship-202627-66-graduate-diploma-vacancies-announced-apply-befor', 'CSPGCL apprenticeship', '66', date '2026-12-01', '', 'both', 'no', ''),
  ('cpcl-executive-recruitment-2026-apply-online-for-41-engineer-officer-posts-no-ga', 'CPCL', '41', date '2026-12-03', 'ME,CE,CSE,EE,EC,CH', 'degree', 'no', '2+ years'),
  ('nhpc-recruitment-2026-through-gate-2026-apply-online-for-trainee-engineer-office', 'NHPC', '45', date '2026-12-26', 'CSE,EC', 'degree', 'yes', '')
) as v (slug, org, posts, last_date, branches, level, gate, experience)
where p.slug = v.slug and p.job_org = '';
