#!/usr/bin/env node
/**
 * Adds the SSC JE and RRB JE course pages to an existing database and turns
 * the homepage's third course card into "Government Jobs".
 *
 *   npm run add-govt-courses            show what would change, change nothing
 *   npm run add-govt-courses -- --apply make the changes
 *
 * For each of ssc-je and rrb-je (content from src/lib/defaults.ts):
 *   - no course with that web address -> inserted, with its syllabus rows;
 *   - a course exists but is a bare stub (a few words, no highlights) -> filled in;
 *   - a course exists with real content -> left alone.
 * Syllabus rows are only added to a course that has none.
 *
 * The homepage card is only changed while it still has the original GPSC
 * wording, so an admin edit is never overwritten. Its button opens the
 * Government jobs section once migration 0010 has been run; before that the
 * script keeps the enquiry button and says so.
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local.");
  process.exit(1);
}

const apply = process.argv.includes("--apply");
const D = await import("../src/lib/defaults.ts");
const sb = createClient(url, key, { auth: { persistSession: false } });

function fail(what, error) {
  console.error(`${what}: ${error.message}`);
  process.exit(1);
}

console.log(apply ? "Applying changes.\n" : "Dry run - nothing will change. Add -- --apply to make the changes.\n");

for (const slug of ["ssc-je", "rrb-je"]) {
  const def = D.courses.find((c) => c.slug === slug);
  const { id: _seedId, ...row } = def;
  const { data: existing, error } = await sb.from("courses").select("id, title, overview, highlights").eq("slug", slug).maybeSingle();
  if (error) fail(`courses (${slug})`, error);

  let courseId = existing?.id;
  if (!existing) {
    console.log(`+ ${slug}: add course "${row.title}"`);
    if (apply) {
      const { data, error: e } = await sb.from("courses").insert(row).select("id").single();
      if (e) fail(`insert ${slug}`, e);
      courseId = data.id;
    }
  } else if ((existing.overview ?? "").trim().length < 40 && !(existing.highlights ?? "").trim()) {
    console.log(`~ ${slug}: fill in the stub course "${existing.title}" -> "${row.title}"`);
    if (apply) {
      const { error: e } = await sb.from("courses").update(row).eq("id", existing.id);
      if (e) fail(`update ${slug}`, e);
    }
  } else {
    console.log(`= ${slug}: already has content - left alone`);
  }

  // Syllabus rows, only for a course that has none.
  let subjectCount = 0;
  if (courseId) {
    const { count, error: e } = await sb.from("course_subjects").select("*", { count: "exact", head: true }).eq("course_id", courseId);
    if (e) fail(`course_subjects (${slug})`, e);
    subjectCount = count ?? 0;
  }
  const subjects = D.courseSubjects.filter((s) => s.course_id === def.id);
  if (subjectCount === 0) {
    console.log(`+ ${slug}: add ${subjects.length} syllabus subjects`);
    if (apply && courseId) {
      const rows = subjects.map(({ id: _id, course_id: _c, ...rest }) => ({ ...rest, course_id: courseId }));
      const { error: e } = await sb.from("course_subjects").insert(rows);
      if (e) fail(`insert syllabus ${slug}`, e);
    }
  } else {
    console.log(`= ${slug}: already has ${subjectCount} syllabus subjects - left alone`);
  }
}

// The homepage card: only while it still has the original GPSC wording.
const card = D.courseCards.find((c) => c.id === "course-gpsc");
const { data: allCards, error: cardErr } = await sb.from("course_cards").select("id, title, action");
if (cardErr) fail("course_cards", cardErr);
// The original card, or our own earlier run that had to fall back to the
// enquiry button before migration 0010.
const cards = (allCards ?? []).filter(
  (c) => c.title === "GPSC Coaching" || (c.title === card.title && c.action !== card.action),
);
if (!cards.length) {
  console.log("= homepage card: already done, or changed in admin - left alone");
} else {
  const { id: _id, visible: _v, sort_order: _s, image_url: _i, ...fields } = card;
  console.log(`~ homepage card: "GPSC Coaching" -> "${fields.title}"`);
  if (apply) {
    let { error: e } = await sb.from("course_cards").update(fields).eq("id", cards[0].id);
    if (e && /check constraint/i.test(e.message)) {
      console.log("  ! migration 0010 has not been run yet, so the button keeps opening the enquiry form.");
      console.log("    Run supabase/migrations/0010_government_jobs.sql in the SQL editor, then run this again.");
      ({ error: e } = await sb
        .from("course_cards")
        .update({ ...fields, action: "enquiry", button_label: "Enquire about government job courses" })
        .eq("id", cards[0].id));
    }
    if (e) fail("update homepage card", e);
  }
}

console.log(apply ? "\nDone." : "\nDry run finished.");
