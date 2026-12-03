import { after } from "next/server";
import { cleanString, clientIp, fail, isHoneypotTripped, normalisePhone, ok, rateLimit } from "@/lib/api";
import { labDef } from "@/lib/labs";
import { notifyTeam, recordMessageOutcome, sendStudentMessage } from "@/lib/messaging";
import { getServiceClient } from "@/lib/supabase";

/**
 * A student unlocking an extra inside a Concept Lab (step-by-step solutions,
 * the lab report, exam mode, the fault lab) with their name and phone.
 *
 * Saved to its own list (lab_leads) - these students came to learn, not to
 * enquire, so the team follows them up differently. The unlock itself never
 * depends on this succeeding: the browser remembers it either way, because a
 * student shouldn't lose a solution to a database hiccup.
 */

const EXTRAS: Record<string, string> = {
  solutions: "step-by-step solutions",
  report: "the lab report",
  exam: "GATE exam mode",
  fault: "the fault lab",
};

export async function POST(request: Request) {
  if (!rateLimit(clientIp(request))) {
    return fail("Too many submissions. Please wait a minute and try again.", 429);
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return fail("Invalid request.");
  }
  if (isHoneypotTripped(body)) return ok({ stored: false });

  const full_name = cleanString(body.full_name, 120);
  const phone = normalisePhone(body.phone);
  const branch = cleanString(body.branch, 120);
  const labSlug = cleanString(body.lab, 80);
  const unlocked = cleanString(body.unlocked, 40);

  if (full_name.length < 2) return fail("Please enter your name.");
  if (!phone) return fail("Please enter a valid 10-digit mobile number.");
  const lab = labDef(labSlug);
  if (!lab || !EXTRAS[unlocked]) return fail("Invalid request.");

  const lead = { full_name, phone, branch, lab: lab.slug, unlocked };
  let rowId: string | null = null;
  const supabase = getServiceClient();
  if (supabase) {
    const { data, error } = await supabase.from("lab_leads").insert(lead).select("id").single();
    if (error) console.error("[lab-lead] insert failed:", error.message);
    else rowId = (data as { id: string } | null)?.id ?? null;
  }

  const what = `${EXTRAS[unlocked]} in the ${lab.title} lab`;
  after(() =>
    notifyTeam(`Concept Lab unlock: ${full_name}`, [
      `Name: ${full_name}`,
      `Phone: ${phone}`,
      `Branch: ${branch || "-"}`,
      `Unlocked: ${what}`,
      "",
      rowId ? "Saved to the Lab leads list." : "WARNING: could not be saved to the database.",
    ]),
  );

  const sent = await sendStudentMessage(phone, {
    kind: "lab",
    params: [full_name, what],
    text: `Hi ${full_name}, this confirms that you have unlocked ${what} in the Acumen Concept Lab on this device. You can open it again at https://acumengateacademy.com/lab`,
  });
  if (supabase && rowId) {
    const id = rowId;
    after(() => recordMessageOutcome(supabase, "lab_leads", id, sent));
  }

  return ok({ stored: Boolean(rowId), whatsapp: sent.delivered });
}
