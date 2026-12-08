"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Crop / zoom / rotate an image in the admin before it is uploaded (client,
 * Dec 2026: photos kept landing on the site with faces cut off).
 *
 * The frame stays fixed in the middle at the chosen shape; the image moves
 * and zooms under it (drag, mouse wheel, pinch, or the slider). The shape
 * starts on the one the site actually uses for this image, so what you frame
 * here is what visitors see. "Full image" keeps everything and only rotates.
 *
 * Everything happens on a canvas in the browser - no library, nothing leaves
 * the device until "Crop & upload". The result is capped at 2000 px on its
 * long side (2400 px for a full image), which also keeps phone photos well
 * under the 8 MB upload limit.
 */

export interface CropHint {
  /** width / height of the frame the site shows this image in. */
  aspect: number;
  /** Plain words for that frame, e.g. "Mentor card". */
  label: string;
}

type Shape = { key: string; label: string; aspect: number | null };

const SHAPES: Shape[] = [
  { key: "free", label: "Full image", aspect: null },
  { key: "1:1", label: "Square", aspect: 1 },
  { key: "4:3", label: "4 : 3", aspect: 4 / 3 },
  { key: "3:4", label: "3 : 4", aspect: 3 / 4 },
  { key: "16:9", label: "16 : 9", aspect: 16 / 9 },
];

const MAX_SIDE = 2000;
const MAX_SIDE_FULL = 2400;
const MAX_BYTES = 8 * 1024 * 1024;

export default function ImageCropper({
  source,
  fileName,
  fileType,
  hint,
  onCancel,
  onDone,
  onSkip,
}: {
  /** An object URL (new file) or the current image's URL. */
  source: string;
  fileName: string;
  fileType: string;
  hint?: CropHint;
  onCancel: () => void;
  /** The cropped file, ready to upload. */
  onDone: (file: File) => void;
  /** Upload the original untouched (only offered for a new file). */
  onSkip?: () => void;
}) {
  const shapes: Shape[] = hint ? [{ key: "site", label: `${hint.label}`, aspect: hint.aspect }, ...SHAPES] : SHAPES;
  const [shape, setShape] = useState<Shape>(shapes[0]);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rot, setRot] = useState(0); // quarter turns
  const [zoom, setZoom] = useState(1);
  const [busy, setBusy] = useState(false);
  const offset = useRef({ x: 0, y: 0 });
  // Start each new framing at the top of the image: in portraits that's where the face is.
  const anchorTop = useRef(true);
  const [, force] = useState(0);
  const redraw = () => force((n) => n + 1);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 600, h: 400 });

  // Load the image (crossOrigin so an already-uploaded one can be read back from storage).
  useEffect(() => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => setImg(im);
    im.onerror = () =>
      setLoadError("This image couldn't be opened for editing. Upload the original file again to crop it.");
    im.src = source;
  }, [source]);

  // Fit the stage to its box.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setSize({ w: r.width, h: r.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Geometry: the rotated image's size, the frame on the stage, and the image's scale.
  const geom = useCallback(() => {
    if (!img) return null;
    const turned = rot % 2 === 1;
    const iw = turned ? img.naturalHeight : img.naturalWidth;
    const ih = turned ? img.naturalWidth : img.naturalHeight;
    const pad = 28;
    const sw = Math.max(40, size.w - pad * 2);
    const sh = Math.max(40, size.h - pad * 2);
    const aspect = shape.aspect ?? iw / ih;
    let fw = sw;
    let fh = fw / aspect;
    if (fh > sh) {
      fh = sh;
      fw = fh * aspect;
    }
    const base = Math.max(fw / iw, fh / ih); // image just covers the frame
    const scale = base * (shape.aspect === null ? 1 : zoom);
    // Keep the frame inside the image.
    const mx = Math.max(0, (iw * scale - fw) / 2);
    const my = Math.max(0, (ih * scale - fh) / 2);
    if (anchorTop.current) {
      offset.current = { x: 0, y: my };
      anchorTop.current = false;
    }
    offset.current.x = Math.min(mx, Math.max(-mx, offset.current.x));
    offset.current.y = Math.min(my, Math.max(-my, offset.current.y));
    return { iw, ih, fw, fh, scale, cx: size.w / 2, cy: size.h / 2 };
  }, [img, rot, size, shape, zoom]);

  // Draw.
  useEffect(() => {
    const c = canvasRef.current;
    const g = geom();
    if (!c || !g || !img) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(size.w * dpr);
    c.height = Math.round(size.h * dpr);
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#141112";
    ctx.fillRect(0, 0, size.w, size.h);

    ctx.save();
    ctx.translate(g.cx + offset.current.x, g.cy + offset.current.y);
    ctx.rotate((rot * Math.PI) / 2);
    ctx.scale(g.scale, g.scale);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    ctx.restore();

    // Dim everything outside the frame.
    const fx = g.cx - g.fw / 2;
    const fy = g.cy - g.fh / 2;
    ctx.fillStyle = "rgba(10,8,9,0.62)";
    ctx.beginPath();
    ctx.rect(0, 0, size.w, size.h);
    ctx.rect(fx, fy, g.fw, g.fh);
    ctx.fill("evenodd");
    // Frame + thirds.
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 2;
    ctx.strokeRect(fx, fy, g.fw, g.fh);
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const t of [1 / 3, 2 / 3]) {
      ctx.moveTo(fx + g.fw * t, fy);
      ctx.lineTo(fx + g.fw * t, fy + g.fh);
      ctx.moveTo(fx, fy + g.fh * t);
      ctx.lineTo(fx + g.fw, fy + g.fh * t);
    }
    ctx.stroke();
    // Corner marks.
    ctx.strokeStyle = "#E31E24";
    ctx.lineWidth = 3;
    const k = 16;
    for (const [x, y, dx, dy] of [
      [fx, fy, 1, 1],
      [fx + g.fw, fy, -1, 1],
      [fx, fy + g.fh, 1, -1],
      [fx + g.fw, fy + g.fh, -1, -1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * k, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * k);
      ctx.stroke();
    }
  });

  // Drag to move, pinch / wheel to zoom.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; z: number } | null>(null);
  const canZoom = shape.aspect !== null;

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), z: zoom };
    }
  }
  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current && canZoom) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      setZoom(Math.min(5, Math.max(1, pinch.current.z * (d / pinch.current.d))));
      return;
    }
    offset.current.x += e.clientX - prev.x;
    offset.current.y += e.clientY - prev.y;
    redraw();
  }
  function onUp(e: React.PointerEvent<HTMLCanvasElement>) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  }

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const onWheel = (e: WheelEvent) => {
      if (!canZoom) return;
      e.preventDefault();
      setZoom((z) => Math.min(5, Math.max(1, z * (e.deltaY < 0 ? 1.08 : 1 / 1.08))));
    };
    c.addEventListener("wheel", onWheel, { passive: false });
    return () => c.removeEventListener("wheel", onWheel);
  }, [canZoom]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onCancel]);

  function pickShape(s: Shape) {
    setShape(s);
    setZoom(1);
    anchorTop.current = true;
  }

  async function finish() {
    const g = geom();
    if (!g || !img) return;
    setBusy(true);
    try {
      // The frame in the rotated image's own pixels.
      const cw = g.fw / g.scale;
      const ch = g.fh / g.scale;
      const cx0 = g.iw / 2 - offset.current.x / g.scale - cw / 2;
      const cy0 = g.ih / 2 - offset.current.y / g.scale - ch / 2;
      const cap = shape.aspect === null ? MAX_SIDE_FULL : MAX_SIDE;
      const k = Math.min(1, cap / Math.max(cw, ch));
      const out = document.createElement("canvas");
      out.width = Math.max(1, Math.round(cw * k));
      out.height = Math.max(1, Math.round(ch * k));
      const ctx = out.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      ctx.scale(k, k);
      ctx.translate(-cx0, -cy0);
      ctx.translate(g.iw / 2, g.ih / 2);
      ctx.rotate((rot * Math.PI) / 2);
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);

      // Keep transparency for PNG/GIF/WebP sources (logos); photos go out as JPEG.
      const keepAlpha = /png|gif|webp/.test(fileType);
      const type = keepAlpha ? "image/png" : "image/jpeg";
      let blob: Blob | null = null;
      for (const q of [0.9, 0.8, 0.7]) {
        blob = await new Promise<Blob | null>((res) => out.toBlob(res, type, q));
        if (!blob || blob.size <= MAX_BYTES || keepAlpha) break;
      }
      if (!blob) throw new Error("Couldn't prepare the cropped image.");
      const base = fileName.replace(/\.[a-z0-9]+$/i, "") || "image";
      onDone(new File([blob], `${base}-cropped.${keepAlpha ? "png" : "jpg"}`, { type }));
    } catch {
      setLoadError("This image couldn't be cropped here. Upload the original file again to crop it.");
      setBusy(false);
    }
  }

  const ui = (
    <div className="fixed inset-0 z-[200] flex items-end justify-center bg-charcoal/70 p-0 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Crop image">
      <div className="flex max-h-[100dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-lifted sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div>
            <p className="font-display text-lg font-bold text-charcoal">Crop &amp; position</p>
            <p className="text-xs text-muted">
              {shape.aspect === null ? "The whole image is kept - rotate it if it's sideways." : "Drag to move · scroll or pinch to zoom · the area inside the frame is what the site shows."}
            </p>
          </div>
          <button type="button" onClick={onCancel} aria-label="Cancel" className="grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-offwhite hover:text-charcoal">
            <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div ref={wrapRef} className="relative h-[min(56vh,440px)] w-full touch-none bg-[#141112]">
          {loadError ? (
            <p className="absolute inset-0 grid place-items-center px-8 text-center text-sm text-white/80">{loadError}</p>
          ) : !img ? (
            <p className="absolute inset-0 grid place-items-center text-sm text-white/60">Opening the image…</p>
          ) : null}
          <canvas
            ref={canvasRef}
            className={`absolute inset-0 h-full w-full ${img && !loadError ? "" : "invisible"} ${canZoom ? "cursor-grab active:cursor-grabbing" : ""}`}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          />
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Shape">
            {shapes.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => pickShape(s)}
                aria-pressed={shape.key === s.key}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                  shape.key === s.key ? "bg-charcoal text-white" : "bg-offwhite text-charcoal hover:bg-line"
                }`}
              >
                {s.key === "site" ? `★ ${s.label}` : s.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-muted">Zoom</span>
            <input
              type="range"
              min={1}
              max={5}
              step={0.01}
              value={zoom}
              disabled={!canZoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 accent-[#E31E24] disabled:opacity-40"
              aria-label="Zoom"
            />
            <button
              type="button"
              onClick={() => {
                setRot((r) => (r + 1) % 4);
                anchorTop.current = true;
              }}
              className="btn-ghost px-3 text-xs"
            >
              ↻ Rotate
            </button>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2">
            <button type="button" onClick={onCancel} className="btn-ghost">
              Cancel
            </button>
            {onSkip && (
              <button type="button" onClick={onSkip} className="btn-ghost text-muted">
                Upload as it is
              </button>
            )}
          </div>
          <button type="button" onClick={finish} disabled={!img || !!loadError || busy} className="btn-primary disabled:opacity-50">
            {busy ? "Preparing…" : shape.aspect === null && rot === 0 ? "Use this image" : "Crop & upload"}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(ui, document.body);
}
