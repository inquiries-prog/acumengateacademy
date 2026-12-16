"use client";

import { useRef, useState } from "react";
import { nCr, nPr } from "@/lib/lab/maths/stats";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, fmt, label } from "../plane";
import { panelTitle } from "../../plot";

/**
 * Conditional probability and Bayes' theorem as areas: a unit square split
 * into A and Aᶜ (widths), each column shaded up to P(B | ·). The shaded
 * area is P(B) (total probability); the share of it inside A is P(A | B).
 * A small calculator below covers ⁿPᵣ and ⁿCᵣ.
 */

const PRESETS: { key: string; label: string; pa: number; pba: number; pbac: number; names: [string, string, string] }[] = [
  { key: "test", label: "Rare disease, good test", pa: 0.01, pba: 0.95, pbac: 0.05, names: ["Has the disease", "No disease", "Tests positive"] },
  { key: "mach", label: "Two machines, defects", pa: 0.6, pba: 0.02, pbac: 0.03, names: ["Made by machine A", "Made by machine B", "Defective"] },
  { key: "indep", label: "Independent events", pa: 0.4, pba: 0.3, pbac: 0.3, names: ["A", "Aᶜ", "B"] },
  { key: "bsc", label: "Noisy channel", pa: 0.5, pba: 0.9, pbac: 0.1, names: ["1 sent", "0 sent", "1 received"] },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Probability as area",
    body: "The square has area 1. The left column (width P(A)) is A, the right is Aᶜ. In each column the shaded part is B: heights P(B | A) and P(B | Aᶜ), so each shaded area is a joint probability, e.g. P(A ∩ B) = P(A)·P(B | A).",
    preset: "mach",
  },
  {
    stage: "Basics",
    title: "Total probability",
    body: "P(B) is all the shaded area: P(B) = P(B | A)P(A) + P(B | Aᶜ)P(Aᶜ). With 60% of parts from A (2% defective) and 40% from B (3%): P(defective) = 0.012 + 0.012 = 0.024.",
    preset: "mach",
  },
  {
    stage: "Core",
    title: "Bayes: flip the condition",
    body: "Given B happened, we're somewhere in the shaded area. P(A | B) is the fraction of it that lies in A: P(A ∩ B)/P(B). For the defective part: 0.012/0.024 = 0.5 - equally likely from either machine.",
    preset: "mach",
  },
  {
    stage: "Core",
    title: "The base-rate trap",
    body: "A test that's 95% accurate for a disease 1 in 100 people have: P(disease | positive) is only about 16%. The sliver of true positives is dwarfed by false positives from the 99% who are healthy.",
    preset: "test",
  },
  {
    stage: "Advanced",
    title: "Independence",
    body: "If P(B | A) = P(B | Aᶜ), knowing A tells you nothing about B: the shading is level, P(A ∩ B) = P(A)P(B) and P(A | B) = P(A). That's the definition of independent events.",
    preset: "indep",
  },
  {
    stage: "Advanced",
    title: "A binary channel",
    body: "1s and 0s sent equally often, each flipped with probability 0.1. Received a 1? P(1 sent | 1 received) = 0.45/0.5 = 0.9. Change the priors and watch the posterior move.",
    preset: "bsc",
  },
];

export default function BayesSim({ tab }: { tab: number }) {
  const [pa, setPa] = useState(0.6);
  const [pba, setPba] = useState(0.02);
  const [pbac, setPbac] = useState(0.03);
  const [names, setNames] = useState<[string, string, string]>(PRESETS[1].names);
  const [n, setN] = useState(10);
  const [r, setR] = useState(3);
  const [preset, setPreset] = useState("mach");
  const pAB = pa * pba;
  const pAcB = (1 - pa) * pbac;
  const pB = pAB + pAcB;
  const post = pB > 0 ? pAB / pB : NaN;
  const indep = Math.abs(pba - pbac) < 1e-9;

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const st = useRef({ pa, pba, pbac, pB, post, names });
  st.current = { pa, pba, pbac, pB, post, names };

  useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch) => {
    const s = st.current;
    ctx.clearRect(0, 0, cw, ch);
    const side = cw >= 560;
    const sq = side ? Math.min(cw * 0.58, ch - 90) : Math.min(cw - 40, ch * 0.56);
    const x0 = side ? 30 : (cw - sq) / 2;
    const y0 = 40;
    // Visual heights: tiny probabilities would be invisible, so use a minimum visible sliver (labels keep the true values).
    const vis = (p: number) => (p > 0 && p < 0.02 ? 0.02 : p);
    const wa = sq * Math.max(0.03, Math.min(0.97, vis(s.pa)));
    panelTitle(ctx, x0, 12, "THE WHOLE SAMPLE SPACE (AREA = 1)");
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    ctx.fillRect(x0, y0, sq, sq);
    // Small conditional probabilities would be slivers: magnify both columns' heights by the same factor
    // (areas stay in proportion, so the picture of P(A | B) is still right) and say so.
    const top = Math.max(s.pba, s.pbac);
    const zoom = top > 0 && top < 0.25 ? Math.min(40, Math.floor(0.6 / top)) : 1;
    const hA = sq * Math.min(1, vis(s.pba) * zoom);
    const hC = sq * Math.min(1, vis(s.pbac) * zoom);
    if (zoom > 1) label(ctx, x0 + sq - 4, y0 + 12, `B heights magnified ×${zoom}`, C.amber, "right");
    ctx.fillStyle = "rgba(255,90,95,0.55)";
    ctx.fillRect(x0, y0 + sq - hA, wa, hA);
    ctx.fillStyle = "rgba(124,196,255,0.45)";
    ctx.fillRect(x0 + wa, y0 + sq - hC, sq - wa, hC);
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x0, y0, sq, sq);
    ctx.beginPath();
    ctx.moveTo(x0 + wa, y0);
    ctx.lineTo(x0 + wa, y0 + sq);
    ctx.stroke();
    label(ctx, x0 + wa / 2, y0 + sq + 14, `${s.names[0]}: ${fmt(s.pa, 3)}`, C.red, "center");
    label(ctx, x0 + wa + (sq - wa) / 2, y0 + sq + 30, `${s.names[1]}: ${fmt(1 - s.pa, 3)}`, C.blue, "center");
    label(ctx, x0 + 6, y0 + sq - hA - 12, `P(${s.names[2].toLowerCase()} ∩ A) = ${fmt(s.pa * s.pba, 4)}`, "#fff");
    label(ctx, x0 + wa + 6, y0 + sq - hC - 12 - (Math.abs(hA - hC) < 20 ? 18 : 0), `∩ Aᶜ = ${fmt((1 - s.pa) * s.pbac, 4)}`, "#fff");
    // Posterior bar
    const bx = side ? x0 + sq + 50 : x0;
    const by = side ? y0 : y0 + sq + 54;
    const bw = side ? Math.max(70, cw - bx - 30) : sq;
    const bh = side ? sq : 34;
    panelTitle(ctx, bx, by - (side ? 28 : 16), `GIVEN "${s.names[2].toUpperCase()}"`);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fillRect(bx, by, bw, bh);
    if (Number.isFinite(s.post)) {
      if (side) {
        const ha = bh * s.post;
        ctx.fillStyle = "rgba(255,90,95,0.7)";
        ctx.fillRect(bx, by + bh - ha, bw, ha);
        ctx.fillStyle = "rgba(124,196,255,0.55)";
        ctx.fillRect(bx, by, bw, bh - ha);
        label(ctx, bx + bw / 2, by + bh - Math.max(ha / 2, 12), `P(A | B) = ${fmt(s.post * 100, 2)}%`, "#fff", "center");
      } else {
        const wa2 = bw * s.post;
        ctx.fillStyle = "rgba(255,90,95,0.7)";
        ctx.fillRect(bx, by, wa2, bh);
        ctx.fillStyle = "rgba(124,196,255,0.55)";
        ctx.fillRect(bx + wa2, by, bw - wa2, bh);
        label(ctx, bx + bw / 2, by + bh / 2, `P(A | B) = ${fmt(s.post * 100, 2)}%`, "#fff", "center");
      }
    }
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.strokeRect(bx, by, bw, bh);
  });

  function applyPreset(k: string) {
    const q = PRESETS.find((p) => p.key === k);
    if (!q) return;
    setPa(q.pa);
    setPba(q.pba);
    setPbac(q.pbac);
    setNames(q.names);
    setPreset(k);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
    if (typeof d.pa === "number") {
      setPa(d.pa);
      setPba(d.pba ?? pba);
      setPbac(d.pbac ?? pbac);
      setNames(["A", "Aᶜ", "B"]);
      setPreset("");
    }
  });
  const free = () => {
    setPreset("");
    setNames(["A", "Aᶜ", "B"]);
  };

  const story = indep
    ? { title: "Independent", body: `P(B | A) = P(B | Aᶜ) = ${fmt(pba, 3)}, so P(A | B) = P(A) = ${fmt(pa, 3)}: B carries no information about A.` }
    : { title: post < pa ? "B makes A less likely" : "B makes A more likely", body: `Before: P(A) = ${fmt(pa, 3)}. After seeing B: P(A | B) = ${fmt(pAB, 4)} / ${fmt(pB, 4)} = ${fmt(post, 4)}.`, hot: Math.abs(post - pa) > 0.3 };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      canvas={<LabCanvas wrapRef={wrapRef} canvasRef={canvasRef} className="h-[520px] sm:h-[440px] lg:h-auto lg:min-h-[460px] lg:flex-1" label={`Area diagram: P(A) = ${pa}, P(B|A) = ${pba}, P(B|Aᶜ) = ${pbac}.`} />}
      legend={
        <>
          <Legend swatch="border-t-4 border-[#FF5A5F]" label="A ∩ B" />
          <Legend swatch="border-t-4 border-[#7CC4FF]" label="Aᶜ ∩ B" />
          <Legend swatch="border-t-4 border-white/20" label="Not B" />
        </>
      }
      controls={
        <>
          <LabSlider label={`P(A): ${names[0]}`} value={pa} min={0.01} max={0.99} step={0.01} display={fmt(pa, 2)} onChange={(v) => { setPa(v); free(); }} />
          <LabSlider label="P(B | A)" value={pba} min={0} max={1} step={0.01} display={fmt(pba, 2)} onChange={(v) => { setPba(v); free(); }} />
          <LabSlider label="P(B | Aᶜ)" value={pbac} min={0} max={1} step={0.01} display={fmt(pbac, 2)} onChange={(v) => { setPbac(v); free(); }} />
          <div className="rounded-2xl bg-white/[0.05] p-3 ring-1 ring-white/10">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/55">Counting</p>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <LabSlider label="n" value={n} min={1} max={20} step={1} display={String(n)} onChange={(v) => { setN(v); if (r > v) setR(v); }} />
              <LabSlider label="r" value={r} min={0} max={n} step={1} display={String(r)} onChange={setR} />
            </div>
            <p className="mt-2 font-mono text-[12px] text-white/80">
              ⁿPᵣ = n!/(n − r)! = <b className="text-white">{nPr(n, r).toLocaleString("en-IN")}</b>
              <br />ⁿCᵣ = n!/(r!(n − r)!) = <b className="text-white">{nCr(n, r).toLocaleString("en-IN")}</b>
            </p>
          </div>
        </>
      }
      story={story}
      stats={[
        { k: "P(A ∩ B)", v: fmt(pAB, 4) },
        { k: "P(B) total", v: fmt(pB, 4) },
        { k: "P(A | B)", v: Number.isFinite(post) ? fmt(post, 4) : "-", tone: "amber" },
        { k: "P(A ∪ B)", v: fmt(pa + pB - pAB, 4) },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>
            P(B) = P(B | A)P(A) + P(B | Aᶜ)P(Aᶜ) = {fmt(pba, 3)}·{fmt(pa, 3)} + {fmt(pbac, 3)}·{fmt(1 - pa, 3)} = <b>{fmt(pB, 4)}</b>
          </p>
          <p>
            P(A | B) = P(B | A)P(A) / P(B) = {fmt(pAB, 4)} / {fmt(pB, 4)} = <b>{Number.isFinite(post) ? fmt(post, 4) : "-"}</b>
          </p>
          <p>
            P(A ∪ B) = P(A) + P(B) − P(A ∩ B) = <b>{fmt(pa + pB - pAB, 4)}</b>
          </p>
          <p className="mt-2 text-white/50">Independent ⇔ P(A ∩ B) = P(A)P(B) ⇔ P(B | A) = P(B)</p>
          <p className="text-white/50">Mutually exclusive ⇔ P(A ∩ B) = 0 (these can&apos;t also be independent unless one has probability 0)</p>
        </>
      }
    />
  );
}
