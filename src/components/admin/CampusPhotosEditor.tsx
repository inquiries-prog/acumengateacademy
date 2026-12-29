"use client";

import { useState, useTransition } from "react";
import PhotoMarker from "@/components/home/PhotoMarker";
import { saveCollectionRow, type ActionResult } from "@/lib/admin/actions";
import type { CollectionDef } from "@/lib/admin/collections";
import { autoNote, clampMarker, LIMITS, markerOf, NOTE_MAX, type MarkerKey } from "@/lib/campus";
import type { CampusPhoto } from "@/lib/types";
import { Field, SaveButton, StatusMessage } from "./Fields";
import ImageField from "./ImageField";

/**
 * Admin screen for the homepage "Inside Acumen" photos.
 *
 * Its own screen rather than the generic list editor because the red marker
 * has to be placed by eye: click the photo to move the circle, and the note
 * and arrow follow. The preview uses the same drawing code as the homepage.
 */
export default function CampusPhotosEditor({ def, rows }: { def: CollectionDef; rows: CampusPhoto[] }) {
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const [status, setStatus] = useState<ActionResult | null>(null);
  const [, startTransition] = useTransition();

  function save(slug: string, form: FormData) {
    startTransition(async () => {
      const result = await saveCollectionRow(def.slug, slug, form);
      setStatus(result);
      if (result.ok) setOpenSlug(null);
    });
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold">{def.title}</h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-body">{def.description}</p>
      </header>

      <StatusMessage status={status} />

      {rows.length === 0 && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
          One step is left before you can edit these photos: run the database update{" "}
          <strong>0014_campus_photos.sql</strong> in Supabase, then refresh this page. Until then the homepage
          keeps showing the original photos.
        </p>
      )}

      <ul className="space-y-2.5">
        {rows.map((photo) => {
          const open = openSlug === photo.slug;
          return (
            <li key={photo.slug} className="card overflow-hidden">
              <div className="flex items-center gap-3 p-3.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.image_url} alt="" className="h-12 w-[4.5rem] shrink-0 rounded border border-line object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-charcoal">{photo.title}</p>
                  <p className="truncate text-xs text-muted">{photo.caption}</p>
                </div>
                {!photo.visible && (
                  <span className="shrink-0 rounded bg-offwhite px-2 py-1 text-[11px] font-bold text-muted">Hidden</span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setStatus(null);
                    setOpenSlug(open ? null : photo.slug);
                  }}
                  className="btn-secondary shrink-0"
                >
                  {open ? "Close" : "Edit"}
                </button>
              </div>
              {open && (
                <PhotoForm
                  def={def}
                  photo={photo}
                  onSave={(form) => save(photo.slug, form)}
                  onCancel={() => setOpenSlug(null)}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const SLIDERS: Record<"circle" | "note", Array<{ key: MarkerKey; label: string }>> = {
  circle: [
    { key: "circle_x", label: "Left / right" },
    { key: "circle_y", label: "Up / down" },
    { key: "circle_w", label: "Width" },
    { key: "circle_h", label: "Height" },
  ],
  note: [
    { key: "note_x", label: "Left / right" },
    { key: "note_y", label: "Up / down" },
  ],
};

function PhotoForm({
  def,
  photo,
  onSave,
  onCancel,
}: {
  def: CollectionDef;
  photo: CampusPhoto;
  onSave: (form: FormData) => void;
  onCancel: () => void;
}) {
  const [url, setUrl] = useState(photo.image_url);
  const [note, setNote] = useState(photo.note);
  const [showMarker, setShowMarker] = useState(photo.show_marker);
  const [marker, setMarker] = useState(() => markerOf(photo));
  const [moving, setMoving] = useState<"circle" | "note">("circle");

  const field = (name: string) => def.fields.find((f) => f.name === name)!;

  function change(values: Partial<Record<MarkerKey, number>>) {
    const next = { ...marker };
    for (const [key, value] of Object.entries(values) as Array<[MarkerKey, number]>) {
      next[key] = clampMarker(key, value);
    }
    // The note follows the circle; it stays put when only the note is moved.
    const circleMoved = Object.keys(values).some((key) => key.startsWith("circle"));
    setMarker(circleMoved ? { ...next, ...autoNote(next, note.trim()) } : next);
  }

  function place(e: React.MouseEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 100;
    const y = ((e.clientY - box.top) / box.height) * 100;
    // A note is positioned by its baseline, a little below where it's clicked.
    change(moving === "circle" ? { circle_x: x, circle_y: y } : { note_x: x, note_y: y + 2.5 });
  }

  return (
    <div className="border-t border-line bg-offwhite/50 p-5">
      <form action={onSave} className="space-y-4">
        <ImageField
          name="image_url"
          label={field("image_url").label}
          value={photo.image_url}
          folder={def.slug}
          required
          crop={field("image_url").crop}
          onChange={setUrl}
        />
        {url !== photo.image_url && url && showMarker && (
          <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            New photo: check that the red marker below still circles the right thing.
          </p>
        )}

        <Field field={field("title")} value={photo.title} />
        <Field field={field("caption")} value={photo.caption} />
        <Field field={field("alt_text")} value={photo.alt_text} />

        <fieldset className="space-y-4 rounded-lg border border-line bg-white p-4">
          <legend className="px-1 text-sm font-bold text-charcoal">Red marker</legend>
          <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-charcoal">
            <input
              type="checkbox"
              name="show_marker"
              checked={showMarker}
              onChange={(e) => setShowMarker(e.target.checked)}
              className="h-5 w-5 accent-[#E31E24]"
            />
            {field("show_marker").label}
          </label>

          {/* Always submitted, so switching the marker off keeps its settings. */}
          {(Object.keys(LIMITS) as MarkerKey[]).map((key) => (
            <input key={key} type="hidden" name={key} value={marker[key]} />
          ))}
          {!showMarker && <input type="hidden" name="note" value={note} />}

          {showMarker && (
            <>
              <div>
                <label htmlFor="campus-note" className="field-label">
                  {field("note").label}
                </label>
                <input
                  id="campus-note"
                  name="note"
                  value={note}
                  maxLength={NOTE_MAX}
                  onChange={(e) => setNote(e.target.value)}
                  className="field"
                />
                <p className="mt-1.5 text-xs text-muted">
                  Up to {NOTE_MAX} letters. Leave it blank to draw only the circle.
                </p>
              </div>

              <div className="flex flex-wrap gap-2" role="group" aria-label="What to move">
                {(["circle", "note"] as const).map((part) => (
                  <button
                    key={part}
                    type="button"
                    aria-pressed={moving === part}
                    onClick={() => setMoving(part)}
                    className={`min-h-11 rounded-lg border px-4 text-sm font-semibold transition-colors ${
                      moving === part ? "border-charcoal bg-charcoal text-white" : "border-line bg-white text-charcoal"
                    }`}
                  >
                    {part === "circle" ? "Move the circle" : "Move the note"}
                  </button>
                ))}
              </div>

              <div className="grid gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
                <div>
                  {/* The sliders do the same by keyboard. */}
                  <div
                    onClick={place}
                    data-marker-stage
                    className="relative aspect-[3/2] w-full cursor-crosshair overflow-hidden rounded-xl bg-charcoal"
                  >
                    {url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    )}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 grid h-[30%] place-items-end bg-gradient-to-t from-charcoal to-transparent p-3 text-xs font-semibold text-white/80">
                      The title and text go here
                    </div>
                    <PhotoMarker marker={marker} note={note.trim()} drawn />
                  </div>
                  <p className="mt-2 text-xs text-muted">
                    {moving === "circle"
                      ? "Click on what the marker should circle. The note and arrow move with it."
                      : "Click where the note should go. The arrow follows."}
                  </p>
                </div>

                <div className="space-y-3">
                  {SLIDERS[moving].map(({ key, label }) => (
                    <label key={key} className="block text-sm font-semibold text-charcoal">
                      {label}
                      <input
                        type="range"
                        min={LIMITS[key][0]}
                        max={LIMITS[key][1]}
                        step={0.5}
                        value={marker[key]}
                        onChange={(e) => change({ [key]: Number(e.target.value) })}
                        className="mt-1 block w-full accent-[#E31E24]"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}
        </fieldset>

        <Field field={field("visible")} value={photo.visible} />
        <Field field={field("sort_order")} value={photo.sort_order} />

        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          <SaveButton />
          <button type="button" onClick={onCancel} className="btn-secondary">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
