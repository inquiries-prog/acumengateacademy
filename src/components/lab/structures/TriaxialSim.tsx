"use client";

import { useEffect, useRef, useState } from "react";
import { triaxial } from "@/lib/lab/structures";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../LabFrame";
import { LabSlider, useLabAnimation } from "../LabKit";
import { useTabLoad } from "../maths/ChapterLab";
import { fmt } from "../maths/plane";
import { MONO } from "../plot";
import { Scene, type RGB, type V3 } from "./scene3d";
import { useOrbit } from "./useOrbit";

/**
 * The triaxial test: a cylindrical soil sample in a cell under confining
 * pressure σ₃, loaded axially by the piston (σ₁). The Mohr circle grows
 * until it touches the Mohr-Coulomb envelope τ = c + σ tan φ; then the
 * sample shears along a plane at θ = 45° + φ/2 from the horizontal.
 */

const PRESETS: { key: string; label: string; sig3: number; c: number; phi: number; sig1: number }[] = [
  { key: "csand", label: "c-φ soil: intact", sig3: 100, c: 20, phi: 28, sig1: 290 },
  { key: "fail", label: "c-φ soil: at failure", sig3: 100, c: 20, phi: 28, sig1: 344 },
  { key: "sand", label: "Dense sand (c = 0)", sig3: 100, c: 0, phi: 38, sig1: 420 },
  { key: "clay", label: "Clay, undrained (φ = 0)", sig3: 100, c: 35, phi: 0, sig1: 170 },
  { key: "confine", label: "More confinement", sig3: 300, c: 20, phi: 28, sig1: 900 },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Confine, then squeeze",
    body: "The cell water presses on the sample from all sides with σ₃. The piston then adds axial stress until σ₁ is large enough to shear it. The deviator stress σ₁ − σ₃ is what the piston adds.",
    preset: "csand",
  },
  {
    stage: "Basics",
    title: "Mohr's circle meets the envelope",
    body: "The stresses in the sample are the Mohr circle from σ₃ to σ₁. Soil fails when that circle touches the strength envelope τ = c + σ tan φ. Press Play to ramp the piston and watch the circle grow until it touches.",
    preset: "fail",
  },
  {
    stage: "Core",
    title: "The failure plane is at 45° + φ/2",
    body: "Shear stress is largest on the 45° plane, but friction there is high too. The critical plane - where the circle touches - is steeper: θ = 45° + φ/2 from the horizontal. With φ = 28°, θ = 59°.",
    preset: "fail",
  },
  {
    stage: "Core",
    title: "Clean sand: no cohesion",
    body: "With c = 0 the envelope passes through the origin and σ₁f = σ₃·tan²(45° + φ/2). For φ = 38° that's 4.2σ₃: the strength grows in proportion to the confinement.",
    preset: "sand",
  },
  {
    stage: "Advanced",
    title: "Saturated clay, undrained: φ = 0",
    body: "In an unconsolidated undrained test the envelope is flat (φu = 0): every circle at failure has the same radius cu, whatever σ₃. The plane is at 45°, and qu = 2cu in an unconfined test.",
    preset: "clay",
  },
  {
    stage: "Advanced",
    title: "Confinement raises the strength",
    body: "Triple σ₃ (100 → 300 kPa) and σ₁f rises from 344 to 897 kPa. The friction part σ₃·tan²(45° + φ/2) grows with the confinement; the cohesion part 2c·tan(45° + φ/2) stays the same. That's why soil deeper down is stronger.",
    preset: "confine",
  },
];

export default function TriaxialSim({ tab }: { tab: number }) {
  const [sig3, setSig3] = useState(100);
  const [c, setC] = useState(20);
  const [phi, setPhi] = useState(28);
  const [sig1, setSig1] = useState(290);
  const [preset, setPreset] = useState("csand");
  const t = triaxial(sig3, c, phi, sig1);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const orbit = useOrbit({ yaw: -0.5, pitch: 0.28, dist: 40, target: [0, 0.8, 0] });
  const ramp = useRef<{ t0: number; from: number } | null>(null);
  const now = useRef(0);
  const st = useRef({ sig3, c, phi, sig1 });
  st.current = { sig3, c, phi, sig1 };

  const { playing, setPlaying } = useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch, time) => {
    now.current = time;
    if (cw < 60 || ch < 60) return; // hidden tab: nothing to draw
    const s = st.current;
    let s1 = s.sig1;
    if (playing) {
      // Ramp σ₁ from σ₃ up to 115% of the failure stress over 6 s, then hold.
      const f = triaxial(s.sig3, s.c, s.phi, s.sig3).sig1f;
      const k = Math.min(1, ((time - (ramp.current?.t0 ?? time)) % 8) / 6);
      if (!ramp.current) ramp.current = { t0: time, from: s.sig3 };
      s1 = s.sig3 + k * (f * 1.15 - s.sig3);
    }
    const m = triaxial(s.sig3, s.c, s.phi, s1);
    ctx.clearRect(0, 0, cw, ch);
    const side = cw >= 560;
    const sceneW = side ? cw * 0.56 : cw;
    const sceneH = side ? ch : ch * 0.58;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, sceneW, sceneH);
    ctx.clip();
    const sc = new Scene(sceneW, sceneH, orbit.cam.current, 20);
    sc.floor(-7.2, 8, 2);
    // Base, top cap, piston and tie rods of the cell
    sc.box([0, -6.6, 0], [9, 1.0, 9], [110, 116, 128]);
    const H = 10;
    const R = 2.4;
    const bulge = Math.min(0.5, (m.deviator / Math.max(1, m.deviatorF)) * 0.35);
    const failed = m.failed;
    const theta = (m.thetaF * Math.PI) / 180;
    const slip = failed ? Math.min(1.6, 0.6 + (m.ratio - 1) * 4) : 0;
    // Sample as stacked rings; above the slip plane the material slides down-dip.
    const rings = 14;
    const segs = 18;
    const yc = -6.1 + H / 2; // centre of the sample
    const planeY = (x: number) => Math.tan(theta) * x; // failure plane through the centre, rising along +x at θf
    const pt = (j: number, i: number): V3 => {
      const y = -H / 2 + (j / rings) * H;
      const a = (i / segs) * Math.PI * 2;
      const rr = R * (1 + bulge * Math.sin((Math.PI * j) / rings));
      let x = rr * Math.cos(a);
      let yy = yc + y;
      const z = rr * Math.sin(a);
      if (failed && y > planeY(x)) {
        x -= slip * Math.cos(theta);
        yy -= slip * Math.sin(theta);
      }
      return [x, yy, z];
    };
    const soil: RGB = failed ? [205, 120, 90] : [190, 150, 100];
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < segs; i++) {
        const yRel = -H / 2 + ((j + 0.5) / rings) * H;
        const above = yRel > planeY(R * Math.cos(((i + 0.5) / segs) * Math.PI * 2));
        sc.quad([pt(j, i), pt(j, i + 1), pt(j + 1, i + 1), pt(j + 1, i)], failed && above ? [215, 105, 95] : soil, 1, "rgba(0,0,0,0.12)");
      }
    // Slip plane outline
    if (failed || s1 >= m.sig1f * 0.85) {
      const ring: V3[] = [];
      for (let i = 0; i <= 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const x = R * 1.02 * Math.cos(a);
        ring.push([x, yc + Math.max(-H / 2, Math.min(H / 2, planeY(x))), R * 1.02 * Math.sin(a)]);
      }
      for (let i = 0; i < 36; i++) sc.line(ring[i], ring[i + 1], failed ? "#FF5A5F" : "rgba(252,211,77,0.8)", 2, failed ? [] : [5, 4]);
      sc.label([R + 2.2, yc + Math.min(H / 2, planeY(R)), 0], `θf = ${fmt(m.thetaF, 1)}°`, failed ? "#FF6B6F" : "#FCD34D");
    }
    const topY = -6 + H - 0.1 + (failed ? -slip * Math.sin(theta) : 0);
    sc.box([0, topY + 0.35, 0], [R * 2.3, 0.7, R * 2.3], [150, 156, 168]);
    sc.tube([0, topY + 0.7, 0], [0, topY + 4.5, 0], 0.45, [200, 205, 215]);
    // Transparent cell wall and tie rods
    sc.tube([0, -6.1, 0], [0, 5.2, 0], 4.1, [124, 196, 255], 0.08, 24);
    for (const [x, z] of [[-3.8, -3.8], [3.8, -3.8], [3.8, 3.8], [-3.8, 3.8]]) sc.tube([x, -6.1, z], [x, 5.2, z], 0.15, [150, 156, 168]);
    sc.label([2.6, topY + 3.2, 0], `σ₁ = ${fmt(s1, 0)} kPa`, "#FCD34D");
    sc.label([5.2, -2, 0], `σ₃ = ${fmt(s.sig3, 0)} kPa`, "#7CC4FF");
    sc.render(ctx);
    ctx.restore();
    // Mohr diagram
    const bx = side ? sceneW + 14 : 14;
    const by = side ? 26 : sceneH + 18;
    const bw = side ? cw - sceneW - 28 : cw - 28;
    const bh = side ? ch - 60 : ch - sceneH - 36;
    const sMax = Math.max(m.sig1f, s1) * 1.12;
    const scl = Math.min(bw / sMax, (bh * 1.7) / sMax);
    const X = (v: number) => bx + v * scl;
    const Y = (v: number) => by + bh - v * scl;
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx, by + bh);
    ctx.lineTo(bx + bw, by + bh);
    ctx.moveTo(bx, by + bh);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.font = MONO;
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fillText("MOHR DIAGRAM  τ vs σ (kPa)", bx, by - 10);
    // envelope
    const phr = (s.phi * Math.PI) / 180;
    ctx.strokeStyle = "#FF5A5F";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(X(0), Y(s.c));
    ctx.lineTo(X(sMax), Y(s.c + sMax * Math.tan(phr)));
    ctx.stroke();
    const circle = (a: number, b: number, col: string, dash: number[]) => {
      ctx.save();
      ctx.setLineDash(dash);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(X((a + b) / 2), Y(0), Math.max(0, ((b - a) / 2) * scl), Math.PI, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
    };
    circle(s.sig3, m.sig1f, "rgba(252,211,77,0.55)", [5, 4]);
    circle(s.sig3, s1, failed ? "#FF5A5F" : "#7CC4FF", []);
    // tangent point at failure
    ctx.fillStyle = "#FCD34D";
    ctx.beginPath();
    ctx.arc(X(m.sigN), Y(m.tauF), 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fillText(`τ = ${fmt(s.c, 0)} + σ tan ${fmt(s.phi, 0)}°`, bx + 6, Y(s.c + sMax * Math.tan(phr) * 0.85) - 8);
    ctx.fillStyle = failed ? "#FF6B6F" : "#6EE7B7";
    ctx.font = "700 11px ui-monospace, monospace";
    ctx.fillText(failed ? "SHEARED" : `Intact - ${fmt(m.ratio * 100, 0)}% of the way to failure`, 12, 18);
  });

  // Start still; Play ramps the piston to failure.
  useEffect(() => setPlaying(false), [setPlaying]);

  function applyPreset(k: string) {
    const q = PRESETS.find((x) => x.key === k);
    if (!q) return;
    setSig3(q.sig3);
    setC(q.c);
    setPhi(q.phi);
    setSig1(q.sig1);
    setPlaying(false);
    setPreset(k);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
    if (typeof d.sig3 === "number") {
      setSig3(d.sig3);
      setC(d.c ?? 0);
      setPhi(d.phi ?? 30);
      setSig1(d.sig1 ?? d.sig3 * 2);
      setPreset("");
    }
  });
  const free = () => {
    setPreset("");
    setPlaying(false);
  };

  const story = t.failed
    ? { title: "Sheared", body: `The Mohr circle (σ₃ = ${fmt(sig3, 0)}, σ₁ = ${fmt(sig1, 0)} kPa) reaches the envelope. The sample slides along a plane at θf = 45° + φ/2 = ${fmt(t.thetaF, 1)}°, where σ = ${fmt(t.sigN, 1)} and τ = ${fmt(t.tauF, 1)} kPa.`, hot: true }
    : { title: "Intact", body: `The circle is ${fmt(t.ratio * 100, 0)}% of the way to the envelope. It will fail at σ₁f = ${fmt(t.sig1f, 1)} kPa, a deviator stress of ${fmt(t.deviatorF, 1)} kPa. Press Play to ramp the piston.` };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      playing={playing}
      onTogglePlay={() => {
        ramp.current = null;
        setPlaying(!playing);
      }}
      canvas={
        <LabCanvas
          wrapRef={wrapRef}
          canvasRef={canvasRef}
          className="h-[600px] sm:h-[440px] lg:h-auto lg:min-h-[460px] lg:flex-1"
          label={`Triaxial sample, σ₃ = ${sig3} kPa, σ₁ = ${sig1} kPa.`}
          onPointerDown={orbit.onDown}
          onPointerMove={orbit.onMove}
          onPointerUp={orbit.onUp}
          cursor="grab"
        />
      }
      legend={
        <>
          <Legend swatch="border-t-2 border-[#FF5A5F]" label="Envelope τ = c + σ tan φ" />
          <Legend swatch="border-t-2 border-[#7CC4FF]" label="Current Mohr circle" />
          <Legend swatch="border-t-2 border-dashed border-[#FCD34D]" label="Circle at failure" />
        </>
      }
      controls={
        <>
          <LabSlider label="Cell pressure σ₃" value={sig3} min={0} max={400} step={10} display={`${sig3} kPa`} onChange={(v) => { setSig3(v); free(); }} />
          <LabSlider label="Cohesion c" value={c} min={0} max={80} step={1} display={`${c} kPa`} onChange={(v) => { setC(v); free(); }} />
          <LabSlider label="Friction angle φ" value={phi} min={0} max={45} step={1} display={`${phi}°`} onChange={(v) => { setPhi(v); free(); }} />
          <LabSlider label="Axial stress σ₁ (piston)" value={sig1} min={sig3} max={Math.max(sig3 + 10, Math.round(t.sig1f * 1.3))} step={1} display={`${sig1} kPa`} hint="Or press Play to ramp it to failure." onChange={(v) => { setSig1(v); free(); }} />
        </>
      }
      story={story}
      stats={[
        { k: "σ₁ at failure", v: `${fmt(t.sig1f, 1)} kPa`, tone: "amber" },
        { k: "Deviator σ₁ − σ₃", v: `${fmt(t.deviator, 1)} kPa`, sub: `at failure ${fmt(t.deviatorF, 1)}` },
        { k: "Failure plane θf", v: `${fmt(t.thetaF, 1)}°`, sub: "from the horizontal" },
        { k: "Sample", v: t.failed ? "Sheared" : "Intact", tone: t.failed ? "red" : undefined },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>σ₁f = σ₃·tan²(45° + φ/2) + 2c·tan(45° + φ/2)</p>
          <p>
            = {fmt(sig3, 0)}·tan²({fmt(t.thetaF, 1)}°) + 2·{fmt(c, 0)}·tan({fmt(t.thetaF, 1)}°) = <b>{fmt(t.sig1f, 2)} kPa</b>
          </p>
          <p>θf = 45° + φ/2 = <b>{fmt(t.thetaF, 1)}°</b></p>
          <p>On the failure plane: σf = {fmt(t.sigN, 2)} kPa, τf = {fmt(t.tauF, 2)} kPa</p>
          <p className="mt-2 text-white/50">Unconfined (σ₃ = 0): qu = 2c·tan(45° + φ/2); clay with φ = 0: qu = 2cu</p>
        </>
      }
    />
  );
}
