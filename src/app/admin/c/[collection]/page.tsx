import { notFound } from "next/navigation";
import CampusPhotosEditor from "@/components/admin/CampusPhotosEditor";
import CollectionEditor from "@/components/admin/CollectionEditor";
import { collections, getCollection, type CollectionDef } from "@/lib/admin/collections";
import { readRows } from "@/lib/admin/data";
import { getServiceClient } from "@/lib/supabase";
import type { CampusPhoto } from "@/lib/types";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ collection: string }> };

export function generateStaticParams() {
  return collections.map((c) => ({ collection: c.slug }));
}

export async function generateMetadata({ params }: Params) {
  const { collection } = await params;
  const def = getCollection(collection);
  return { title: def?.title ?? "Admin", robots: { index: false, follow: false } };
}

/**
 * One screen for every content list (SRS 9.2).
 *
 * The collection registry decides the fields, labels and help text, so all of
 * these sections behave identically for the client.
 */
export default async function CollectionPage({ params }: Params) {
  const { collection } = await params;
  const def = getCollection(collection);
  if (!def) notFound();

  if (def.ensureRows) await ensureRows(def.table, def.pk ?? "id", def.ensureRows());

  const [rows, resolved] = await Promise.all([
    readRows<Record<string, unknown>>(def.table, def.orderBy ?? { column: "sort_order" }),
    resolveOptions(def),
  ]);

  if (resolved.slug === "campus-photos") {
    return <CampusPhotosEditor def={resolved} rows={rows as unknown as CampusPhoto[]} />;
  }
  return <CollectionEditor def={resolved} rows={rows} />;
}

/**
 * Fills in select fields whose choices come from another table ("Which
 * course", "Which branch"). A field that isn't required gets a "None" choice.
 */
async function resolveOptions(def: CollectionDef): Promise<CollectionDef> {
  const fields = await Promise.all(
    def.fields.map(async (field) => {
      if (!field.optionsFrom) return field;
      const { table, value, label, orderBy } = field.optionsFrom;
      const rows = await readRows<Record<string, unknown>>(table, { column: orderBy ?? "sort_order" });
      const options = rows.map((r) => ({ value: String(r[value] ?? ""), label: String(r[label] ?? r[value] ?? "") }));
      return {
        ...field,
        optionsFrom: undefined,
        options: field.required ? options : [{ value: "", label: "None" }, ...options],
      };
    }),
  );
  // Functions can't be sent to the client editor.
  const { ensureRows: _ensure, ...rest } = def;
  return { ...rest, fields };
}

/** Adds any rows that must exist but don't yet; existing rows are left untouched. */
async function ensureRows(table: string, pk: string, rows: Record<string, unknown>[]) {
  const supabase = getServiceClient();
  if (!supabase || rows.length === 0) return;
  const { error } = await supabase.from(table).upsert(rows, { onConflict: pk, ignoreDuplicates: true });
  // Before the migration that creates the table, there is nothing to fill.
  if (error && error.code !== "PGRST205") console.error(`[admin] ensure rows in ${table}:`, error.message);
}
