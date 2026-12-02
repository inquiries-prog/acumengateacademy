import LeadsTable from "@/components/admin/LeadsTable";
import { readRows } from "@/lib/admin/data";
import { LABS } from "@/lib/labs";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Concept Lab leads",
  robots: { index: false, follow: false },
};

const EXTRA: Record<string, string> = {
  solutions: "Step-by-step solutions",
  report: "Lab report",
  exam: "GATE exam mode",
  fault: "Fault lab",
};

/**
 * Students who gave their name and phone to unlock an extra inside a Concept
 * Lab. They came to study a topic, so they're warm leads for that branch.
 */
export default async function AdminLabLeadsPage() {
  const rows = (
    await readRows<Record<string, unknown>>("lab_leads", { column: "created_at", ascending: false })
  ).map((r) => ({
    ...r,
    lab: LABS.find((l) => l.slug === r.lab)?.title ?? r.lab,
    unlocked: EXTRA[String(r.unlocked)] ?? r.unlocked,
  }));

  return (
    <LeadsTable
      table="lab_leads"
      title="Concept Lab leads"
      description="Students who unlocked an extra in the Concept Lab (step-by-step solutions, the lab report, exam mode or the fault lab). They were studying that topic when they signed up - a good moment to offer a free demo class for their branch."
      exportType="lab"
      nameKey="full_name"
      phoneKey="phone"
      columns={[
        { key: "full_name", label: "Name" },
        { key: "phone", label: "Phone" },
        { key: "branch", label: "Branch" },
        { key: "lab", label: "Lab" },
        { key: "unlocked", label: "Unlocked" },
        { key: "confirmation_status", label: "WhatsApp" },
      ]}
      rows={rows}
    />
  );
}
