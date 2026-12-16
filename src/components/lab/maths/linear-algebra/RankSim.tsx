"use client";

import { useRef, useState } from "react";
import { colDir2, det2, nullDir2, rref, type M2 } from "@/lib/lab/maths/linalg";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, arrow, drawPlaneGrid, fmt, label, plane } from "../plane";

/**
 * A 2×2 matrix as a map of the plane: the grid and the unit square morph
 * from I to A. The columns of A are where e₁ and e₂ land, |det A| is the
 * area scale, a negative det flips orientation, and a singular A squashes
 * the plane onto its column space while its null space goes to 0.
 */

const PRESETS: { key: string; label: string; m: M2 }[] = [
  { key: "id", label: "Identity", m: [[1, 0], [0, 1]] },
  { key: "scale", label: "Stretch", m: [[2, 0], [0, 0.5]] },
  { key: "rot", label: "Rotate 90°", m: [[0, -1], [1, 0]] },
  { key: "shear", label: "Shear", m: [[1, 1.5], [0, 1]] },
  { key: "refl", label: "Reflect (det < 0)", m: [[1, 0], [0, -1]] },
  { key: "rank1", label: "Rank 1 (singular)", m: [[2, 1], [1, 0.5]] },
  { key: "proj", label: "Project onto x-axis", m: [[1, 0], [0, 0]] },
  { key: "zero", label: "Zero matrix", m: [[0, 0], [0, 0]] },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "The columns are where e₁ and e₂ land",
    body: "A matrix moves every point of the plane. Its first column is where (1, 0) goes, its second column where (0, 1) goes - and the rest of the grid follows, straight lines staying straight.",
    preset: "shear",
  },
  {
    stage: "Basics",
    title: "|det A| is the area scale",
    body: "The unit square becomes a parallelogram of area |det A|. A stretch by 2 and 0.5 keeps the area: det = 1.",
    preset: "scale",
  },
  {
    stage: "Core",
    title: "A negative det flips the plane",
    body: "A reflection keeps areas (|det| = 1) but turns the plane over: e₁ → e₂ is now clockwise. The sign of det is orientation.",
    preset: "refl",
  },
  {
    stage: "Core",
    title: "det = 0: the plane collapses",
    body: "When the columns are parallel the whole plane lands on one line - the column space. Rank is 1, and a whole line of vectors (the null space, red) is sent to 0.",
    preset: "rank1",
  },
  {
    stage: "Advanced",
    title: "Rank + nullity = number of columns",
    body: "Rank counts the dimensions that survive, nullity the ones crushed to 0. For any m×n matrix they add to n. The projection keeps x (rank 1) and kills y (nullity 1).",
    preset: "proj",
  },
  {
    stage: "Advanced",
    title: "Rank 0 is only the zero matrix",
    body: "Every non-zero matrix has rank at least 1. Rank is also the number of non-zero rows in the echelon form - shown under 'Formulas' with your numbers.",
    preset: "zero",
  },
];

export default function RankSim({ tab }: { tab: number }) {
  const [m, setM] = useState<M2>([[1, 1.5], [0, 1]]);
  const [preset, setPreset] = useState("shear");
  const det = det2(m);
  const { R, rank } = rref(m);
  const nul = nullDir2(m);
  const col = colDir2(m);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const st = useRef({ m, rank, nul, col, det });
  st.current = { m, rank, nul, col, det };
  const { playing, setPlaying } = useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch, time) => {
    const s = st.current;
    const p = plane(cw, ch, { span: 4.2 });
    ctx.clearRect(0, 0, cw, ch);
    drawPlaneGrid(ctx, p);
    // Morph I -> A while playing (3 s there, 1.5 s hold), else show A.
    const cyc = time % 4.5;
    const t = playing ? Math.min(1, cyc / 3) : 1;
    const e = t * t * (3 - 2 * t);
    const M: M2 = [
      [1 + e * (s.m[0][0] - 1), e * s.m[0][1]],
      [e * s.m[1][0], 1 + e * (s.m[1][1] - 1)],
    ];
    const T = (x: number, y: number) => [p.X(M[0][0] * x + M[0][1] * y), p.Y(M[1][0] * x + M[1][1] * y)] as const;
    ctx.save();
    ctx.strokeStyle = "rgba(124,196,255,0.22)";
    ctx.lineWidth = 1;
    const N = 8;
    for (let i = -N; i <= N; i++) {
      ctx.beginPath();
      ctx.moveTo(...T(i, -N));
      ctx.lineTo(...T(i, N));
      ctx.moveTo(...T(-N, i));
      ctx.lineTo(...T(N, i));
      ctx.stroke();
    }
    ctx.restore();
    // Original unit square (dashed) and its image
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.strokeRect(p.X(0), p.Y(1), p.s, p.s);
    ctx.restore();
    const dt = det2(M);
    ctx.beginPath();
    ctx.moveTo(...T(0, 0));
    ctx.lineTo(...T(1, 0));
    ctx.lineTo(...T(1, 1));
    ctx.lineTo(...T(0, 1));
    ctx.closePath();
    ctx.fillStyle = dt < 0 ? "rgba(255,90,95,0.28)" : "rgba(252,211,77,0.22)";
    ctx.fill();
    ctx.strokeStyle = dt < 0 ? C.red : C.amber;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (t === 1 && s.rank === 1 && s.col && s.nul) {
      ctx.save();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(252,211,77,0.7)";
      ctx.beginPath();
      ctx.moveTo(p.X(-20 * s.col[0]), p.Y(-20 * s.col[1]));
      ctx.lineTo(p.X(20 * s.col[0]), p.Y(20 * s.col[1]));
      ctx.stroke();
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = C.red;
      ctx.beginPath();
      ctx.moveTo(p.X(-20 * s.nul[0]), p.Y(-20 * s.nul[1]));
      ctx.lineTo(p.X(20 * s.nul[0]), p.Y(20 * s.nul[1]));
      ctx.stroke();
      ctx.restore();
      label(ctx, p.X(2.6 * s.nul[0]) + 8, p.Y(2.6 * s.nul[1]), "null space → 0", C.red);
      label(ctx, p.X(3.2 * s.col[0]) + 8, p.Y(3.2 * s.col[1]) - 14, "column space", C.amber);
    }
    arrow(ctx, ...T(0, 0), ...T(1, 0), C.blue, 3, 11);
    arrow(ctx, ...T(0, 0), ...T(0, 1), C.violet, 3, 11);
    const [ax, ay] = T(1, 0);
    const [bx, by] = T(0, 1);
    label(ctx, ax + 8, ay, "Ae₁", C.blue);
    label(ctx, bx + 8, by - 10, "Ae₂", C.violet);
    label(ctx, 12, 16, `t = ${t.toFixed(2)}   area = ${fmt(Math.abs(dt), 2)}`, C.muted);
  });

  function setEntry(i: 0 | 1, j: 0 | 1, v: number) {
    const n: M2 = [[...m[0]], [...m[1]]] as M2;
    n[i][j] = v;
    setM(n);
    setPreset("");
  }
  function applyPreset(key: string) {
    const q = PRESETS.find((r) => r.key === key);
    if (!q) return;
    setM([[...q.m[0]], [...q.m[1]]] as M2);
    setPreset(key);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
    if (typeof d.a === "number") setM([[d.a, d.b ?? 0], [d.c ?? 0, d.d ?? 0]]);
  });

  const inv = Math.abs(det) > 1e-9;
  const story =
    rank === 2
      ? det < 0
        ? { title: "Invertible, orientation flipped", body: `det = ${fmt(det, 3)} < 0: areas scale by ${fmt(-det, 3)} and the plane is turned over. Still rank 2 - every vector has exactly one pre-image.` }
        : { title: "Invertible: rank 2", body: `det = ${fmt(det, 3)} ≠ 0. The columns are independent, the plane maps onto the whole plane, and only 0 maps to 0.` }
      : rank === 1
        ? { title: "Singular: rank 1", body: "det = 0. The columns are parallel, so the whole plane lands on one line (the column space) and a line of vectors - the null space - is crushed to 0.", hot: true }
        : { title: "Rank 0", body: "Every vector goes to 0: the null space is the whole plane (nullity 2).", hot: true };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      playing={playing}
      onTogglePlay={() => setPlaying(!playing)}
      canvas={<LabCanvas wrapRef={wrapRef} canvasRef={canvasRef} label={`The plane transformed by A = [[${m[0].join(", ")}], [${m[1].join(", ")}]].`} />}
      legend={
        <>
          <Legend swatch="border-t-2 border-[#7CC4FF]" label="Ae₁ = column 1" />
          <Legend swatch="border-t-2 border-[#C4B5FD]" label="Ae₂ = column 2" />
          <Legend swatch="border-t-4 border-[#FCD34D]/70" label="Image of the unit square" />
          <Legend swatch="border-t-2 border-dashed border-[#FF5A5F]" label="Null space" />
        </>
      }
      controls={
        <>
          <p className="text-[13px] font-semibold text-white/85">Matrix A</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-4">
            {([
              [0, 0, "a₁₁"],
              [0, 1, "a₁₂"],
              [1, 0, "a₂₁"],
              [1, 1, "a₂₂"],
            ] as const).map(([i, j, k]) => (
              <LabSlider key={k} label={k} value={m[i][j]} min={-3} max={3} step={0.25} display={fmt(m[i][j], 2)} onChange={(v) => setEntry(i, j, v)} />
            ))}
          </div>
          <p className="text-[11px] text-white/45">Press Play to watch the plane morph from I to A.</p>
        </>
      }
      story={story}
      stats={[
        { k: "det A", v: fmt(det, 3), tone: inv ? undefined : "red" },
        { k: "Rank", v: String(rank), tone: "amber" },
        { k: "Nullity", v: String(2 - rank) },
        { k: "Invertible?", v: inv ? "Yes" : "No", tone: inv ? undefined : "red" },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>
            A = [{fmt(m[0][0], 2)} {fmt(m[0][1], 2)}; {fmt(m[1][0], 2)} {fmt(m[1][1], 2)}]
          </p>
          <p>
            det A = ({fmt(m[0][0], 2)})({fmt(m[1][1], 2)}) − ({fmt(m[0][1], 2)})({fmt(m[1][0], 2)}) = <b>{fmt(det, 3)}</b>
          </p>
          <p className="mt-2">
            RREF = [{fmt(R[0][0], 2)} {fmt(R[0][1], 2)}; {fmt(R[1][0], 2)} {fmt(R[1][1], 2)}] → rank = <b>{rank}</b> (non-zero rows)
          </p>
          <p>
            rank + nullity = {rank} + {2 - rank} = <b>2</b> = number of columns
          </p>
          {inv ? (
            <p className="mt-2">
              A⁻¹ = (1/{fmt(det, 3)})·[{fmt(m[1][1], 2)} {fmt(-m[0][1], 2)}; {fmt(-m[1][0], 2)} {fmt(m[0][0], 2)}]
            </p>
          ) : (
            <p className="mt-2">A⁻¹ does not exist (det A = 0)</p>
          )}
          <p className="mt-2 text-white/50">det(AB) = det A·det B · det(Aᵀ) = det A · det(kA) = kⁿ det A</p>
        </>
      }
    />
  );
}
