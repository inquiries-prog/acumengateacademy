"use client";

import { useRef, useState } from "react";
import { TRUSSES, determinacy, solveTruss } from "@/lib/lab/structures";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../LabFrame";
import { LabSlider, useLabAnimation } from "../LabKit";
import { useTabLoad } from "../maths/ChapterLab";
import { Segmented, Select } from "../maths/ui";
import { fmt } from "../maths/plane";
import { Scene, stressRGB, type V3 } from "./scene3d";
import { useOrbit } from "./useOrbit";

/**
 * A footbridge made of two plane trusses (Warren or Pratt), solved by the
 * direct stiffness method. Members are coloured by force (red tension, blue
 * compression); zero-force members are drawn dashed. Tap a member to remove
 * it: a statically determinate truss (m + r = 2j) then becomes a mechanism.
 */

type Load = "mid" | "deck" | "cart";
const PRESETS: { key: string; label: string; truss: string; load: Load; P: number; cart?: number }[] = [
  { key: "warren", label: "Warren, midspan load", truss: "warren", load: "mid", P: 60 },
  { key: "pratt", label: "Pratt: zero-force members", truss: "pratt", load: "mid", P: 60 },
  { key: "deck", label: "Uniform deck load", truss: "pratt", load: "deck", P: 80 },
  { key: "cart", label: "A cart crossing", truss: "warren", load: "cart", P: 40, cart: 0.3 },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Members carry only axial force",
    body: "Pin-jointed, loaded at the joints: every bar is pure tension (red) or compression (blue). Under a downward load the top chord is squeezed and the bottom chord stretched, just like the fibres of a beam.",
    preset: "warren",
  },
  {
    stage: "Basics",
    title: "Zero-force members",
    body: "At an unloaded joint where two members are in line and a third joins them, that third member carries nothing. In the Pratt truss with a midspan load, all three verticals are zero-force (dashed). Note: the Warren truss has none.",
    preset: "pratt",
  },
  {
    stage: "Core",
    title: "Method of joints, checked",
    body: "At the left support RA = 30 kN; the end diagonal at 45° then carries RA/sin 45° = 42.4 kN in compression. Every number here satisfies ΣFx = ΣFy = 0 at every joint.",
    preset: "pratt",
  },
  {
    stage: "Core",
    title: "Spread load: every member works",
    body: "Load at every deck joint and the forces grow towards the middle of the chords - the same shape as a beam's bending moment diagram.",
    preset: "deck",
  },
  {
    stage: "Advanced",
    title: "Moving load: influence",
    body: "Press Play and the cart rolls across. Each member's force traces its influence line: diagonals swap between tension and compression as the cart passes them.",
    preset: "cart",
  },
  {
    stage: "Advanced",
    title: "Remove a member: mechanism",
    body: "These trusses are just determinate: m + r = 2j. Tap any member to remove it - now m + r < 2j, the stiffness matrix becomes singular and the truss collapses. Tap it again to put it back.",
    preset: "warren",
  },
];

export default function TrussSim({ tab }: { tab: number }) {
  const [tk, setTk] = useState("warren");
  const [load, setLoad] = useState<Load>("mid");
  const [P, setP] = useState(60);
  const [cart, setCart] = useState(0.3);
  const [removed, setRemoved] = useState<Set<number>>(new Set());
  const [preset, setPreset] = useState("warren");
  const T = TRUSSES.find((t) => t.key === tk)!;

  const loadsFor = (pos: number) => {
    const l = new Array(T.joints.length).fill(0);
    if (load === "mid") l[2] = P;
    else if (load === "deck") T.deck.forEach((j, i) => (l[j] = i === 0 || i === T.deck.length - 1 ? P / 8 : P / 4)); // P per panel shared to joints
    else {
      const u = pos * (T.deck.length - 1);
      const i = Math.min(T.deck.length - 2, Math.floor(u));
      const f = u - i;
      l[T.deck[i]] += P * (1 - f);
      l[T.deck[i + 1]] += P * f;
    }
    return l;
  };
  const res = solveTruss(T, loadsFor(cart), removed);
  const det = determinacy(T, removed.size);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const orbit = useOrbit({ yaw: -0.35, pitch: 0.3, dist: 40, target: [8, 1.8, 0] });
  const lastScene = useRef<Scene | null>(null);
  const downAt = useRef<{ x: number; y: number } | null>(null);
  const st = useRef({ T, removed, loadsFor, load, cart });
  st.current = { T, removed, loadsFor, load, cart };

  const { playing, setPlaying } = useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch, time) => {
    const s = st.current;
    const pos = s.load === "cart" && playing ? 0.5 - 0.5 * Math.cos(time * 0.6) : s.cart;
    const loads = s.loadsFor(pos);
    const r = solveTruss(s.T, loads, s.removed);
    ctx.clearRect(0, 0, cw, ch);
    const sc = new Scene(cw, ch, orbit.cam.current, cw < 560 ? 24 : 21);
    lastScene.current = sc;
    sc.floor(-1.6, 14, 2);
    const W = 1.6; // half the deck width: two trusses at z = ±W
    const peak = r.stable ? Math.max(1e-9, ...r.forces.map(Math.abs)) : 1;
    const collapse = r.stable ? 0 : Math.min(1, ((time * 0.8) % 2.5) / 1.5);
    const jp = (j: number, z: number): V3 => {
      const J = s.T.joints[j];
      const sag = collapse * 2.2 * Math.sin((Math.PI * J.x) / 16);
      return [J.x, J.y - sag, z];
    };
    s.T.members.forEach(([a, b], i) => {
      if (s.removed.has(i)) {
        for (const z of [-W, W]) sc.line(jp(a, z), jp(b, z), "rgba(255,90,95,0.35)", 1.5, [3, 5]);
        return;
      }
      const f = r.stable ? r.forces[i] : 0;
      for (const z of [-W, W]) {
        if (r.stable && f === 0) sc.line(jp(a, z), jp(b, z), "rgba(255,255,255,0.45)", 2, [6, 5]);
        else sc.tube(jp(a, z), jp(b, z), 0.16, r.stable ? stressRGB(f / peak) : [160, 90, 90], 1, 8);
      }
      if (r.stable) {
        const A = s.T.joints[a];
        const B = s.T.joints[b];
        sc.label([(A.x + B.x) / 2, (A.y + B.y) / 2 + 0.35, W], f === 0 ? "0" : `${f > 0 ? "+" : "−"}${fmt(Math.abs(f), 1)}`, f > 0 ? "#FF8A8D" : f < 0 ? "#9CC9FF" : "rgba(255,255,255,0.6)");
      }
    });
    // Cross beams and deck
    s.T.joints.forEach((J, j) => {
      sc.line(jp(j, -W), jp(j, W), "rgba(255,255,255,0.25)", 1.5);
      sc.box(jp(j, W), [0.32, 0.32, 0.32], [220, 225, 235]);
      sc.box(jp(j, -W), [0.32, 0.32, 0.32], [220, 225, 235]);
      if (J.sup) sc.box([J.x, J.y - 0.8, 0], [1.2, 1.0, W * 2.6], [110, 116, 128]);
    });
    for (let i = 0; i < s.T.deck.length - 1; i++) {
      const a = s.T.deck[i];
      const b = s.T.deck[i + 1];
      sc.quad([jp(a, -W), jp(b, -W), jp(b, W), jp(a, W)], [90, 80, 70], 0.55);
    }
    // Loads
    loads.forEach((p, j) => {
      if (p <= 0) return;
      const [x, y] = jp(j, 0);
      sc.tube([x, y + 3.2, 0], [x, y + 0.9, 0], 0.12, [252, 211, 77], 1, 6);
      sc.tube([x, y + 0.9, 0], [x, y + 0.25, 0], 0.4, [252, 211, 77], 1, 8, 0.02);
      sc.label([x, y + 3.7, 0], `${fmt(p, 1)} kN`, "#FCD34D");
    });
    sc.render(ctx);
    ctx.font = "700 11px ui-monospace, monospace";
    ctx.fillStyle = r.stable ? "#6EE7B7" : "#FF6B6F";
    ctx.fillText(r.stable ? `Stable · RA = ${fmt(r.RA, 1)} kN, RB = ${fmt(r.RB, 1)} kN` : "MECHANISM - the truss collapses", 12, 18);
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.fillText("Tap a member to remove it · drag to turn", 12, ch - 12);
  });

  function hit(x: number, y: number) {
    const sc = lastScene.current;
    if (!sc) return -1;
    let best = -1;
    let bd = 18;
    T.members.forEach(([a, b], i) => {
      for (const z of [-1.6, 1.6]) {
        const A = sc.project([T.joints[a].x, T.joints[a].y, z]);
        const B = sc.project([T.joints[b].x, T.joints[b].y, z]);
        const dx = B.x - A.x;
        const dy = B.y - A.y;
        const t = Math.max(0, Math.min(1, ((x - A.x) * dx + (y - A.y) * dy) / (dx * dx + dy * dy || 1)));
        const d = Math.hypot(x - (A.x + t * dx), y - (A.y + t * dy));
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
    });
    return best;
  }
  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    downAt.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    orbit.onDown(e);
  }
  function onUp(e: React.PointerEvent<HTMLCanvasElement>) {
    orbit.onUp();
    const d = downAt.current;
    downAt.current = null;
    if (!d) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (Math.hypot(x - d.x, y - d.y) > 6) return; // that was a drag, not a tap
    const m = hit(x, y);
    if (m < 0) return;
    setRemoved((old) => {
      const n = new Set(old);
      if (n.has(m)) n.delete(m);
      else n.add(m);
      return n;
    });
    setPreset("");
  }

  function applyPreset(k: string) {
    const q = PRESETS.find((x) => x.key === k);
    if (!q) return;
    setTk(q.truss);
    setLoad(q.load);
    setP(q.P);
    if (q.cart !== undefined) setCart(q.cart);
    setRemoved(new Set());
    setPlaying(q.load === "cart");
    setPreset(k);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
  });

  const zeros = res.stable ? res.forces.filter((f, i) => f === 0 && !removed.has(i)).length : 0;
  const maxT = res.stable ? Math.max(0, ...res.forces) : 0;
  const maxC = res.stable ? Math.min(0, ...res.forces) : 0;
  const story = !res.stable
    ? { title: "Mechanism", body: `With ${removed.size} member${removed.size > 1 ? "s" : ""} removed, m + r = ${det.m} + ${det.r} = ${det.m + det.r} < 2j = ${2 * det.j}. There's no way to carry the load - the truss folds. Tap the dashed member to put it back.`, hot: true }
    : { title: zeros ? `${zeros} zero-force member${zeros > 1 ? "s" : ""}` : "Every member carries load", body: `m + r = ${det.m} + ${det.r} = ${det.m + det.r} = 2j: statically determinate. Largest tension +${fmt(maxT, 1)} kN, largest compression ${fmt(maxC, 1)} kN.${zeros ? " The dashed members are zero-force for this loading - they still matter for other loads and against buckling." : ""}` };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      playing={playing}
      onTogglePlay={() => setPlaying(!playing)}
      canvas={
        <LabCanvas
          wrapRef={wrapRef}
          canvasRef={canvasRef}
          label={`${T.label} footbridge under a ${P} kN load.`}
          onPointerDown={onDown}
          onPointerMove={orbit.onMove}
          onPointerUp={onUp}
          cursor="pointer"
        />
      }
      legend={
        <>
          <Legend swatch="border-t-4 border-[#FF5A5F]" label="Tension (+)" />
          <Legend swatch="border-t-4 border-[#3278FF]" label="Compression (−)" />
          <Legend swatch="border-t-2 border-dashed border-white/60" label="Zero-force" />
          <Legend swatch="border-t-4 border-[#FCD34D]" label="Loads" />
        </>
      }
      controls={
        <>
          <Select label="Truss" value={tk} options={TRUSSES.map((t) => [t.key, t.label])} onChange={(v) => { setTk(v); setRemoved(new Set()); setPreset(""); }} />
          <Segmented strong={false} value={load} options={[["mid", "Midspan"], ["deck", "Whole deck"], ["cart", "Moving cart"]]} onChange={(v) => { setLoad(v); setPlaying(v === "cart"); setPreset(""); }} />
          <LabSlider label={load === "deck" ? "Total deck load" : "Load"} value={P} min={10} max={150} step={5} display={`${P} kN`} onChange={(v) => { setP(v); setPreset(""); }} />
          {load === "cart" && (
            <LabSlider label="Cart position" value={cart} min={0} max={1} step={0.01} display={`${fmt(cart * 16, 1)} m`} onChange={(v) => { setCart(v); setPlaying(false); setPreset(""); }} />
          )}
          {removed.size > 0 && (
            <button type="button" onClick={() => setRemoved(new Set())} className="rounded-full bg-white/[0.07] px-3.5 py-1.5 text-xs font-bold text-white/80 hover:bg-white/[0.12]">
              Put every member back
            </button>
          )}
          <p className="text-[11px] text-white/45">16 m span, 4 panels of 4 m. Forces are per truss; each side carries half the bridge.</p>
        </>
      }
      story={story}
      stats={[
        { k: "Max tension", v: res.stable ? `+${fmt(maxT, 1)} kN` : "-", tone: "red" },
        { k: "Max compression", v: res.stable ? `${fmt(maxC, 1)} kN` : "-" },
        { k: "Zero-force members", v: res.stable ? String(zeros) : "-", tone: zeros ? "amber" : undefined },
        { k: "m + r vs 2j", v: `${det.m + det.r} vs ${2 * det.j}`, sub: det.degree === 0 ? "determinate" : det.degree < 0 ? "mechanism" : "redundant", tone: det.degree < 0 ? "red" : undefined },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>Determinacy: m + r = 2j → {det.m} + {det.r} {det.m + det.r === 2 * det.j ? "=" : det.m + det.r < 2 * det.j ? "<" : ">"} {2 * det.j}</p>
          {res.stable && <p>Reactions: RA = {fmt(res.RA, 2)} kN, RB = {fmt(res.RB, 2)} kN (ΣM about A)</p>}
          <p>Method of joints: ΣFx = 0, ΣFy = 0 at each joint · sections: ΣM = 0 about a cut</p>
          <p className="mt-2 text-white/50">Zero-force rules: two non-collinear members at an unloaded joint → both 0; three members, two collinear, unloaded → the third is 0</p>
        </>
      }
    />
  );
}
