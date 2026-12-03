"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  buildSurvey,
  earthwork,
  rolesOf,
  SCENARIOS,
  sightOf,
  type BookRow,
  type Earthwork,
  type Role,
  type Survey,
} from "@/lib/lab/levelling";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../LabFrame";
import { LabSlider, useLabAnimation } from "../LabKit";
import { LAB_LOAD_EVENT } from "../LabPyqs";
import { useLabUnlock } from "../LabUnlock";

/**
 * Profile Levelling lab (GATE CE surveying).
 *
 * The field: a line of pegs along a road alignment, a dumpy level on its
 * tripod and a staff on each peg. Pick a peg and the line of sight hits the
 * staff; the eyepiece shows the reading. Below it the student reduces the
 * level book by the HI or rise & fall method, with the arithmetic checks
 * live, then sets a formation grade and sees the cut and fill.
 * Maths: src/lib/lab/levelling.ts.
 */

const TOUR: (TourStep & { pick?: [number, Role] })[] = [
  {
    stage: "Basics",
    title: "The first reading is a back sight",
    body: "Set the level up and sight the staff on a point of known RL - the benchmark. That reading is the back sight (BS), and it fixes the height of the line of sight: HI = RL of BM + BS.",
    preset: "standard",
    pick: [0, "BS"],
  },
  {
    stage: "Basics",
    title: "Bigger reading, lower ground",
    body: "Every other reading from the same setup gives an RL straight away: RL = HI − reading. The staff on the valley dip reads more, because the ground there is further below the line of sight.",
    preset: "standard",
    pick: [1, "IS"],
  },
  {
    stage: "Core",
    title: "A change point carries the level on",
    body: "When the staff can't be read any more, take a fore sight (FS) on a firm point, move the level, and take a back sight on the same point. The point's RL doesn't change - the HI does. Toggle FS / BS on the change point to see both sights.",
    preset: "steep",
    pick: [2, "FS"],
  },
  {
    stage: "Core",
    title: "The three checks must agree",
    body: "ΣBS − ΣFS = ΣRise − ΣFall = Last RL − First RL. Only back and fore sights enter the first sum - intermediate sights cancel out. Fill in the level book below and watch the checks.",
    preset: "standard",
  },
  {
    stage: "Core",
    title: "The tripod height changes the readings, not the RLs",
    body: "Drag the tripod height. Every reading from that setup moves by the same amount and the HI moves with them, so every RL stays put. That's why the first sight on a known point matters.",
    preset: "standard",
    pick: [3, "BS"],
  },
  {
    stage: "Advanced",
    title: "Inverted staff: a minus sign",
    body: "For a soffit above the line of sight the staff is held upside down and the reading booked as negative. Then RL = HI − (−r) = HI + r - the same formula, no special case.",
    preset: "culvert",
    pick: [4, "IS"],
  },
  {
    stage: "Advanced",
    title: "Missing readings: work backwards",
    body: "GATE loves a smudged field book. A missing IS comes from its RL (IS = HI − RL); a missing BS from the next RL (HI = RL + IS); a missing last FS from the last RL. Try the puzzle.",
    preset: "missing",
  },
  {
    stage: "Advanced",
    title: "From the level book to cut and fill",
    body: "Plot the RLs along the chainage and draw the formation grade. Ground above it is cut, below it is fill; where they cross is a grade point. Volumes here use the average end-area rule.",
    preset: "steep",
  },
];

const fmt = (v: number | null | undefined, d = 3) => (v === null || v === undefined || !Number.isFinite(v) ? "-" : v.toFixed(d));
const sgn = (v: number, d = 3) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(d)}`;
const ROLE_NAME: Record<Role, string> = {
  BS: "back sight",
  IS: "intermediate sight",
  FS: "fore sight",
};

type Entries = Record<string, string>;

export default function LevellingLab() {
  const [scKey, setScKey] = useState("standard");
  const sc = SCENARIOS.find((s) => s.key === scKey)!;
  const [tripod, setTripod] = useState(1.5);
  const lockTripod = !!sc.fixed || !!sc.puzzle;
  const survey = useMemo(() => buildSurvey(sc, lockTripod ? 1.5 : tripod), [sc, tripod, lockTripod]);

  const [active, setActive] = useState<{ idx: number; role: Role }>({
    idx: 0,
    role: "BS",
  });
  const row = survey.rows[Math.min(active.idx, survey.rows.length - 1)];
  const roles = rolesOf(row);
  const role = roles.includes(active.role) ? active.role : roles[0];
  const sight = sightOf(row, role)!;
  const setup = survey.setups[sight.setup];

  const [view, setView] = useState<"section" | "3d">("section");
  const [fl0, setFl0] = useState(sc.fl0);
  const [grade, setGrade] = useState(sc.grade);
  const [B, setB] = useState(10);
  const [side, setSide] = useState(0);
  const ew = useMemo(() => earthwork(survey.rows, fl0, grade, B, side), [survey, fl0, grade, B, side]);

  function load(key: string) {
    const s = SCENARIOS.find((x) => x.key === key);
    if (!s) return;
    setScKey(key);
    setFl0(s.fl0);
    setGrade(s.grade);
    setActive({ idx: 0, role: "BS" });
    setTripod(1.5);
  }

  // A PYQ's "Load into the lab" sends the scenario's position in SCENARIOS.
  useEffect(() => {
    function onLoad(e: Event) {
      const d = (e as CustomEvent<Record<string, number>>).detail;
      if (typeof d.scenario === "number" && SCENARIOS[d.scenario]) load(SCENARIOS[d.scenario].key);
    }
    window.addEventListener(LAB_LOAD_EVENT, onLoad);
    return () => window.removeEventListener(LAB_LOAD_EVENT, onLoad);
  }, []);

  // Field canvas.
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cam = useRef({
    yaw: 0.55,
    pitch: 0.6,
    zoom: 1,
    drag: null as null | { x: number; y: number; moved: number },
  });
  const hit = useRef<{ idx: number; x: number; y: number }[]>([]);
  const st = useRef({
    survey,
    active: { idx: row.idx, role },
    sight,
    view,
    fl0,
    grade,
  });
  st.current = {
    survey,
    active: { idx: row.idx, role },
    sight,
    view,
    fl0,
    grade,
  };
  const { playing, setPlaying } = useLabAnimation(wrapRef, canvasRef, (ctx, w, h, t) => {
    hit.current = st.current.view === "3d" ? draw3D(ctx, w, h, t, st.current, cam.current) : drawSection(ctx, w, h, t, st.current);
  });

  // Eyepiece canvas.
  const eyeWrap = useRef<HTMLDivElement>(null);
  const eyeCanvas = useRef<HTMLCanvasElement>(null);
  const eye = useRef(sight.reading);
  eye.current = sight.reading;
  useLabAnimation(eyeWrap, eyeCanvas, (ctx, w, h, t) => drawEyepiece(ctx, w, h, t, eye.current));

  function pick(idx: number) {
    const r = survey.rows[idx];
    const rs = rolesOf(r);
    // Clicking the selected change point again flips FS <-> BS.
    if (idx === row.idx && rs.length > 1) setActive({ idx, role: rs[(rs.indexOf(role) + 1) % rs.length] });
    else setActive({ idx, role: rs[0] });
  }

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    cam.current.drag = { x: e.clientX, y: e.clientY, moved: 0 };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }
  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const d = cam.current.drag;
    if (!d || view !== "3d") return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.x = e.clientX;
    d.y = e.clientY;
    d.moved += Math.abs(dx) + Math.abs(dy);
    cam.current.yaw -= dx * 0.008;
    cam.current.pitch = Math.max(0.15, Math.min(1.4, cam.current.pitch + dy * 0.008));
  }
  function onUp(e: React.PointerEvent<HTMLCanvasElement>) {
    const d = cam.current.drag;
    cam.current.drag = null;
    if (!d || d.moved > 6) return;
    const r = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - r.left;
    const my = e.clientY - r.top;
    let best = -1;
    let bd = 34;
    for (const p of hit.current) {
      const dist = view === "3d" ? Math.hypot(mx - p.x, my - p.y) : Math.abs(mx - p.x);
      if (dist < bd) {
        bd = dist;
        best = p.idx;
      }
    }
    if (best >= 0) pick(best);
  }

  const c = survey.checks;
  const diff = c.last - c.first;
  const story = {
    title: `${row.id} · ${ROLE_NAME[role]}`,
    hot: row.inverted,
    body: storyFor(survey, row, role, sight.reading, setup.hi),
  };

  return (
    <div className="space-y-5">
      <LabFrame
        presets={SCENARIOS.map((s) => ({ key: s.key, label: s.label }))}
        activePreset={scKey}
        onPreset={load}
        playing={playing}
        onTogglePlay={() => setPlaying(!playing)}
        canvas={
          <>
            <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-2 text-[11px] sm:px-5">
              <div className="inline-flex rounded-full bg-white/[0.06] p-0.5">
                {(["section", "3d"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setView(v)}
                    className={`rounded-full px-3 py-1 font-bold ${view === v ? "bg-white text-charcoal" : "text-white/65 hover:text-white"}`}
                  >
                    {v === "section" ? "Section view" : "3D view"}
                  </button>
                ))}
              </div>
              <span className="text-white/45">{view === "3d" ? "Drag to orbit · tap a peg to sight it" : "Tap a peg to sight it"}</span>
            </div>
            <LabCanvas
              wrapRef={wrapRef}
              canvasRef={canvasRef}
              label={`Levelling field: staff on ${row.id}, ${ROLE_NAME[role]} ${fmt(sight.reading)} m from setup ${sight.setup + 1}`}
              className="h-[300px] sm:h-[380px] lg:h-auto lg:min-h-[430px] lg:flex-1"
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              cursor={view === "3d" ? "grab" : "pointer"}
            />
          </>
        }
        legend={
          <>
            <Legend swatch="border-t-2 border-dashed border-[#FF6B6F]" label="Line of sight (HI)" />
            <Legend swatch="border-t-2 border-[#C9B38A]" label="Ground" />
            <Legend swatch="border-t-2 border-dashed border-amber-300" label="Formation grade" />
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-sky-300" /> Change point
            </span>
          </>
        }
        controls={
          <>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/50">Staff on</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {survey.rows.map((r) => (
                  <button
                    key={r.idx}
                    type="button"
                    onClick={() => pick(r.idx)}
                    className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold ring-1 transition-colors ${
                      r.idx === row.idx
                        ? "bg-red text-white ring-red"
                        : r.inverted
                          ? "bg-white/[0.05] text-[#FF8A8D] ring-red/30 hover:bg-white/[0.1]"
                          : r.bs !== null && r.fs !== null
                            ? "bg-white/[0.05] text-sky-200 ring-sky-300/30 hover:bg-white/[0.1]"
                            : "bg-white/[0.05] text-white/75 ring-white/10 hover:bg-white/[0.1]"
                    }`}
                  >
                    {r.id}
                  </button>
                ))}
              </div>
              {roles.length > 1 && (
                <div className="mt-2.5 inline-flex rounded-full bg-white/[0.06] p-0.5 text-[11px]">
                  {roles.map((rr) => (
                    <button
                      key={rr}
                      type="button"
                      onClick={() => setActive({ idx: row.idx, role: rr })}
                      className={`rounded-full px-3 py-1 font-bold ${rr === role ? "bg-sky-300 text-charcoal" : "text-white/65 hover:text-white"}`}
                    >
                      {rr === "FS" ? "FS from setup " + (row.setupOther! + 1) : "BS from setup " + (row.setupBS! + 1)}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-4">
              <div
                ref={eyeWrap}
                className="relative h-[132px] w-[132px] shrink-0 overflow-hidden rounded-full bg-[#0f1117] ring-4 ring-white/10"
              >
                <canvas
                  ref={eyeCanvas}
                  className="absolute inset-0 h-full w-full"
                  role="img"
                  aria-label={`Eyepiece: the cross-hair reads ${fmt(sight.reading)} m`}
                />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/45">Cross-hair reads</p>
                <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${sight.reading < 0 ? "text-[#FF6B6F]" : "text-amber-300"}`}>
                  {sight.reading < 0 ? "−" : ""}
                  {Math.abs(sight.reading).toFixed(3)}
                </p>
                <p className="text-[11px] text-white/50">{sight.reading < 0 ? "staff inverted (−)" : "metres on the staff"}</p>
              </div>
            </div>
            {lockTripod ? (
              <p className="rounded-xl bg-white/[0.05] px-3 py-2 text-[11px] leading-relaxed text-white/55 ring-1 ring-white/10">
                {sc.fixed
                  ? "Readings are fixed to the GATE paper, so the tripod height is locked."
                  : "Tripod locked for the puzzle - the surviving readings stay as booked."}
              </p>
            ) : (
              <LabSlider
                label="Tripod height"
                value={tripod}
                min={1.35}
                max={1.65}
                step={0.01}
                display={`${tripod.toFixed(2)} m`}
                hint="Moves every reading and the HI - never the RLs."
                onChange={setTripod}
              />
            )}
          </>
        }
        story={story}
        stats={[
          {
            k: `HI · setup ${sight.setup + 1}`,
            v: `${fmt(setup.hi)} m`,
            tone: "amber",
          },
          {
            k: `${role} on ${row.id}`,
            v: `${sgn(sight.reading)} m`,
            tone: sight.reading < 0 ? "red" : undefined,
          },
          { k: `RL of ${row.id}`, v: `${fmt(row.rl)} m` },
          {
            k: "ΣBS − ΣFS",
            v: sgn(c.sumBS - c.sumFS),
            sub: `ΣBS ${fmt(c.sumBS)} · ΣFS ${fmt(c.sumFS)}`,
          },
          { k: "ΣRise − ΣFall", v: sgn(c.sumRise - c.sumFall) },
          {
            k: "Last − first RL",
            v: sgn(diff),
            sub: `${fmt(c.last)} − ${fmt(c.first)}`,
          },
          { k: "Cut", v: `${ew.cut.toFixed(0)} m³`, tone: "red" },
          { k: "Fill", v: `${ew.fill.toFixed(0)} m³` },
        ]}
        tour={TOUR}
        onTourStep={(i) => {
          const p = i === null ? undefined : TOUR[i].pick;
          if (p) setActive({ idx: p[0], role: p[1] });
        }}
        formulas={
          <>
            <p>
              HI = RL + BS = {fmt(setup.hi - (survey.rows.find((r) => r.setupBS === sight.setup)?.bs ?? 0))} +{" "}
              {fmt(survey.rows.find((r) => r.setupBS === sight.setup)?.bs)} = <b className="text-amber-300">{fmt(setup.hi)} m</b>
            </p>
            {role === "BS" ? (
              <p>
                {row.id} is where this setup starts: its RL {fmt(row.rl)} is already known.
              </p>
            ) : (
              <p>
                RL({row.id}) = HI − {role} = {fmt(setup.hi)} − ({sgn(sight.reading)}) = <b>{fmt(row.rl)} m</b>
              </p>
            )}
            <p>
              ΣBS − ΣFS = {fmt(c.sumBS)} − {fmt(c.sumFS)} = <b>{sgn(c.sumBS - c.sumFS)}</b>
            </p>
            <p>
              ΣRise − ΣFall = {fmt(c.sumRise)} − {fmt(c.sumFall)} = <b>{sgn(c.sumRise - c.sumFall)}</b>
            </p>
            <p>
              Last − First = {fmt(c.last)} − {fmt(c.first)} = <b>{sgn(diff)}</b>
            </p>
            <p>
              Σ(HI × n) − ΣIS − ΣFS = <b>{fmt(c.hiProducts)}</b> = ΣRL (bar the first) {fmt(c.sumRLexFirst)}
            </p>
            {sc.key === "gate26" && (
              <p>
                Gradient = {sgn(diff)} / {survey.rows[survey.rows.length - 1].ch} m ={" "}
                <b className="text-amber-300">{((diff / survey.rows[survey.rows.length - 1].ch) * 100).toFixed(1)} %</b>
              </p>
            )}
          </>
        }
      />
      <p className="text-[13px] leading-relaxed text-white/55">{sc.note}</p>
      <LevelBook key={scKey + tripod} survey={survey} activeIdx={row.idx} onPick={pick} />
      {ew.sections.length < 2 ? (
        <section className="rounded-[1.75rem] bg-charcoal p-5 text-[13px] text-white/60 ring-1 ring-white/10">
          This field book has only one ground point (the others are overhead), so there&apos;s no profile to draw. Try another scenario for
          the longitudinal section and cut &amp; fill.
        </section>
      ) : (
        <ProfilePanel
          key={scKey}
          survey={survey}
          ew={ew}
          fl0={fl0}
          grade={grade}
          B={B}
          side={side}
          setFl0={setFl0}
          setGrade={setGrade}
          setB={setB}
          setSide={setSide}
        />
      )}
    </div>
  );
}

function storyFor(s: Survey, row: BookRow, role: Role, reading: number, hi: number): string {
  const setupNo = sightOf(row, role)!.setup + 1;
  if (row.idx === 0)
    return `The level is set up (setup ${setupNo}) and the first sight is on ${row.id}, RL ${fmt(row.rl)}. The back sight ${sgn(reading)} fixes the line of sight: HI = ${fmt(row.rl)} + ${sgn(reading)} = ${fmt(hi)} m.`;
  if (role === "BS")
    return `The staff stays on ${row.id} while the level moves to setup ${setupNo}. ${row.id}'s RL is known (${fmt(row.rl)}), so the back sight ${sgn(reading)} gives the new HI = ${fmt(hi)} m.`;
  if (row.inverted)
    return `The point is overhead, so the staff hangs upside down from it and the reading is booked as ${sgn(reading)}. RL = HI − (${sgn(reading)}) = ${fmt(hi)} + ${fmt(Math.abs(reading))} = ${fmt(row.rl)} m - above the line of sight.`;
  if (role === "FS" && row.bs !== null)
    return `Fore sight from setup ${setupNo}: RL = ${fmt(hi)} − ${fmt(reading)} = ${fmt(row.rl)} m. ${row.id} is a change point - toggle to its back sight to carry the level on.`;
  if (role === "FS")
    return `The last sight of the line: RL = ${fmt(hi)} − ${fmt(reading)} = ${fmt(row.rl)} m. Now the checks can be closed.`;
  return `An intermediate sight from setup ${setupNo}: RL = HI − IS = ${fmt(hi)} − ${fmt(reading)} = ${fmt(row.rl)} m.${s.rows[row.idx - 1] && row.rl < s.rows[row.idx - 1].rl ? " The reading went up, so the ground went down." : ""}`;
}

/* ====================================================================== */
/* Level book                                                              */
/* ====================================================================== */

function LevelBook({ survey, activeIdx, onPick }: { survey: Survey; activeIdx: number; onPick: (i: number) => void }) {
  const [method, setMethod] = useState<"HI" | "RF">("HI");
  const [entries, setEntries] = useState<Entries>({});
  const [checked, setChecked] = useState(false);
  const [reveal, setReveal] = useState(false);
  const unlock = useLabUnlock("profile-levelling", "solutions");
  const { rows, checks: c } = survey;

  const num = (k: string) => {
    const v = parseFloat((entries[k] ?? "").replace("−", "-"));
    return Number.isFinite(v) ? v : null;
  };
  const near = (a: number | null, b: number) => a !== null && Math.abs(a - b) < 0.0015;
  const set = (k: string, v: string) => {
    setEntries((e) => ({ ...e, [k]: v }));
    setChecked(false);
  };

  // Every cell the student must fill, with its true value.
  const cells = useMemo(() => {
    const out: { key: string; want: number }[] = [];
    rows.forEach((r) => {
      for (const role of r.hide) {
        const v = role === "BS" ? r.bs : role === "IS" ? r.is : r.fs;
        if (v !== null) out.push({ key: `rd:${r.idx}:${role}`, want: v });
      }
      if (r.idx > 0 && !r.givenRL) out.push({ key: `rl:${r.idx}`, want: r.rl });
      if (method === "HI" && r.hi !== null) out.push({ key: `hi:${r.idx}`, want: r.hi });
      if (method === "RF" && r.idx > 0) out.push({ key: `rf:${r.idx}`, want: (r.rise ?? 0) - (r.fall ?? 0) });
    });
    return out;
  }, [rows, method]);

  const right = cells.filter((x) => near(num(x.key), x.want)).length;
  const done = right === cells.length;
  const value = (k: string, want: number) => (reveal ? want.toFixed(3) : (entries[k] ?? ""));
  const tone = (k: string, want: number) =>
    reveal
      ? "ring-sky-300/40 text-sky-200"
      : !checked || !entries[k]
        ? "ring-white/15"
        : near(num(k), want)
          ? "ring-emerald-400/60 text-emerald-200"
          : "ring-red/60 text-[#FF8A8D]";

  // A plain render helper, not a component: a component declared in here would remount on every keystroke.
  const cell = (k: string, want: number) => (
    <input
      key={k}
      inputMode="decimal"
      aria-label={k}
      value={value(k, want)}
      readOnly={reveal}
      onChange={(e) => set(k, e.target.value)}
      placeholder="?"
      className={`w-[76px] rounded-md bg-black/30 px-1.5 py-1 text-right font-mono text-[12px] text-white outline-none ring-1 focus:ring-amber-300 ${tone(k, want)}`}
    />
  );
  const reading = (r: BookRow, role: Role, v: number | null) => {
    if (v === null) return <span className="text-white/20">·</span>;
    if (r.hide.includes(role)) return cell(`rd:${r.idx}:${role}`, v);
    return <span className={v < 0 ? "text-[#FF8A8D]" : ""}>{sgn(v).replace("+", "")}</span>;
  };

  return (
    <section className="overflow-hidden rounded-[1.75rem] bg-charcoal text-white ring-1 ring-white/10">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="font-display text-lg font-bold">Level book</h3>
          <div className="inline-flex rounded-full bg-white/[0.06] p-0.5 text-[11px]">
            {(["HI", "RF"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMethod(m);
                  setChecked(false);
                }}
                className={`rounded-full px-3 py-1 font-bold ${method === m ? "bg-white text-charcoal" : "text-white/65 hover:text-white"}`}
              >
                {m === "HI" ? "Height of instrument" : "Rise & fall"}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setChecked(true)}
            className="rounded-full bg-emerald-400/15 px-3.5 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-400/25"
          >
            ✓ Check my entries
          </button>
          <button
            type="button"
            onClick={() => (unlock.unlocked ? setReveal((v) => !v) : unlock.request())}
            className="rounded-full bg-white/[0.07] px-3.5 py-1.5 text-xs font-bold text-white/80 hover:bg-white/[0.12]"
          >
            {unlock.unlocked ? (reveal ? "Hide the answers" : "Show the answers") : "🔒 Show the answers"}
          </button>
          {Object.keys(entries).length > 0 && !reveal && (
            <button
              type="button"
              onClick={() => {
                setEntries({});
                setChecked(false);
              }}
              className="rounded-full px-3 py-1.5 text-xs font-semibold text-white/50 hover:text-white"
            >
              Clear
            </button>
          )}
        </div>
      </div>
      <p className="px-4 pt-3 text-[13px] text-white/60 sm:px-5">
        {survey.sc.puzzle
          ? "Fill the lost readings (amber ?) and every RL. Given RLs are printed in white."
          : method === "HI"
            ? "Fill each new HI (on back-sight rows) and every RL. RL = HI − reading; at a change point, new HI = RL + BS."
            : "Fill the rise (+) or fall (−) from the previous reading of the same setup, then the RL. Rise = previous − current."}
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse font-mono text-[12px]">
          <thead>
            <tr className="border-y border-white/10 bg-white/[0.03] text-[10px] uppercase tracking-wider text-white/45">
              <th className="px-3 py-2 text-left">Station</th>
              <th className="px-2 py-2 text-right">Ch (m)</th>
              <th className="px-2 py-2 text-right">BS</th>
              <th className="px-2 py-2 text-right">IS</th>
              <th className="px-2 py-2 text-right">FS</th>
              <th className="px-2 py-2 text-right">{method === "HI" ? "HI" : "Rise (+) / Fall (−)"}</th>
              <th className="px-2 py-2 text-right">RL</th>
              <th className="px-3 py-2 text-left font-sans normal-case tracking-normal">Remarks</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.idx}
                onClick={(e) => {
                  if ((e.target as HTMLElement).tagName !== "INPUT") onPick(r.idx);
                }}
                className={`cursor-pointer border-b border-white/[0.06] ${r.idx === activeIdx ? "bg-red/[0.10]" : "hover:bg-white/[0.03]"}`}
              >
                <td className="px-3 py-1.5 text-left font-bold text-white">{r.id}</td>
                <td className="px-2 py-1.5 text-right text-white/50">{r.ch}</td>
                <td className="px-2 py-1.5 text-right text-sky-200">{reading(r, "BS", r.bs)}</td>
                <td className="px-2 py-1.5 text-right text-white/85">{reading(r, "IS", r.is)}</td>
                <td className="px-2 py-1.5 text-right text-amber-200">{reading(r, "FS", r.fs)}</td>
                <td className="px-2 py-1.5 text-right">
                  {method === "HI" ? (
                    r.hi === null ? (
                      <span className="text-white/20">·</span>
                    ) : (
                      cell(`hi:${r.idx}`, r.hi)
                    )
                  ) : r.idx === 0 ? (
                    <span className="text-white/20">·</span>
                  ) : (
                    cell(`rf:${r.idx}`, (r.rise ?? 0) - (r.fall ?? 0))
                  )}
                </td>
                <td className="px-2 py-1.5 text-right">
                  {r.idx === 0 || r.givenRL ? <b className="text-white">{fmt(r.rl)}</b> : cell(`rl:${r.idx}`, r.rl)}
                </td>
                <td className="px-3 py-1.5 text-left font-sans text-[11.5px] text-white/50">{r.remark}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 font-mono text-[12px] sm:px-5 ${
          done && !reveal ? "border-emerald-400/30 bg-emerald-400/10" : "border-white/10"
        }`}
      >
        <div className="flex flex-wrap gap-2 text-white/75">
          <span className="rounded-md bg-white/[0.05] px-2 py-1">ΣBS − ΣFS = {sgn(c.sumBS - c.sumFS)}</span>
          <span className="rounded-md bg-white/[0.05] px-2 py-1">ΣRise − ΣFall = {sgn(c.sumRise - c.sumFall)}</span>
          <span className="rounded-md bg-white/[0.05] px-2 py-1">
            Your last RL − first ={" "}
            {(() => {
              const last = rows[rows.length - 1];
              const v = last.givenRL || reveal ? last.rl : num(`rl:${last.idx}`);
              return v === null ? "-" : sgn(v - c.first);
            })()}
          </span>
        </div>
        <span className={`font-sans text-xs font-extrabold ${done && !reveal ? "text-emerald-300" : "text-white/55"}`}>
          {reveal ? "Answers shown" : done ? "Level book reduced and checked ✓" : `${right} / ${cells.length} cells right`}
        </span>
      </div>
      {unlock.modal}
    </section>
  );
}

/* ====================================================================== */
/* Profile and earthwork                                                   */
/* ====================================================================== */

function ProfilePanel(p: {
  survey: Survey;
  ew: Earthwork;
  fl0: number;
  grade: number;
  B: number;
  side: number;
  setFl0: (v: number) => void;
  setGrade: (v: number) => void;
  setB: (v: number) => void;
  setSide: (v: number) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const st = useRef(p);
  st.current = p;
  useLabAnimation(wrapRef, canvasRef, (ctx, w, h) => drawProfile(ctx, w, h, st.current.ew));
  const ground = p.ew.sections;
  const glMin = Math.min(...ground.map((g) => g.gl));
  const glMax = Math.max(...ground.map((g) => g.gl));

  return (
    <section className="overflow-hidden rounded-[1.75rem] bg-charcoal text-white ring-1 ring-white/10">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
        <h3 className="font-display text-lg font-bold">Longitudinal section &amp; cut / fill</h3>
        <span className="text-[11px] text-white/45">+ cut · − fill, in metres at each peg</span>
      </div>
      <div className="grid lg:grid-cols-[1fr_300px]">
        <div className="flex flex-col border-white/10 lg:border-r">
          <LabCanvas
            wrapRef={wrapRef}
            canvasRef={canvasRef}
            label="Longitudinal section with formation grade, cut and fill"
            className="h-[260px] sm:h-[300px] lg:h-auto lg:min-h-[300px] lg:flex-1"
          />
          <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-white/10 px-4 py-2.5 text-[11px] font-semibold text-white/60 sm:px-5">
            <Legend swatch="border-t-2 border-[#C9B38A]" label="Ground (RLs)" />
            <Legend swatch="border-t-2 border-dashed border-amber-300" label="Formation" />
            <Legend swatch="h-2.5 bg-[#FF6B6F]/50" label="Cut" />
            <Legend swatch="h-2.5 bg-sky-400/50" label="Fill" />
          </div>
        </div>
        <div className="space-y-5 border-t border-white/10 p-4 sm:p-5 lg:border-t-0">
          <LabSlider
            label="Formation level at chainage 0"
            value={p.fl0}
            min={Math.floor((glMin - 2) * 10) / 10}
            max={Math.ceil((glMax + 2) * 10) / 10}
            step={0.05}
            display={`${p.fl0.toFixed(2)} m`}
            onChange={p.setFl0}
          />
          <LabSlider
            label="Grade"
            value={p.grade * 100}
            min={-6}
            max={6}
            step={0.1}
            display={`${p.grade >= 0 ? "+" : "−"}${Math.abs(p.grade * 100).toFixed(1)} %${p.grade !== 0 ? ` (1 in ${Math.round(1 / Math.abs(p.grade))})` : ""}`}
            onChange={(v) => p.setGrade(Math.round(v * 10) / 1000)}
          />
          <LabSlider label="Formation width B" value={p.B} min={4} max={20} step={0.5} display={`${p.B.toFixed(1)} m`} onChange={p.setB} />
          <LabSlider
            label="Side slope s : 1"
            value={p.side}
            min={0}
            max={2}
            step={0.25}
            display={p.side === 0 ? "vertical" : `${p.side} : 1`}
            onChange={p.setSide}
          />
          <div className="rounded-2xl bg-white/[0.05] p-4 font-mono text-[12px] leading-relaxed text-white/75 ring-1 ring-white/10">
            <p>FL(x) = FL₀ + g·x</p>
            <p>d = GL − FL (+ cut, − fill)</p>
            <p>A = (B + s·|d|)·|d|</p>
            <p>V = L·(A₁ + A₂)/2 (end-area rule)</p>
            <p className="mt-2 font-sans text-[13px]">
              Cut <b className="text-[#FF8A8D]">{p.ew.cut.toFixed(1)} m³</b> · Fill{" "}
              <b className="text-sky-200">{p.ew.fill.toFixed(1)} m³</b>
            </p>
            {p.ew.gradePoints.length > 0 && (
              <p className="font-sans text-[12px] text-white/55">
                Grade points at {p.ew.gradePoints.map((x) => `${x.toFixed(1)} m`).join(", ")}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ====================================================================== */
/* Drawing                                                                 */
/* ====================================================================== */

type FieldState = {
  survey: Survey;
  active: { idx: number; role: Role };
  sight: { setup: number; reading: number };
  fl0: number;
  grade: number;
};

const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";
const GROUND = "#C9B38A";

function drawSection(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, s: FieldState) {
  const { survey } = s;
  const rows = survey.rows;
  ctx.clearRect(0, 0, W, H);
  const padL = 46;
  const padR = 22;
  const padT = 34;
  const padB = 44;
  const ch0 = rows[0].ch;
  const ch1 = rows[rows.length - 1].ch;
  const ground = rows.filter((r) => !r.inverted);
  const gAt = (ch: number) => {
    if (ground.length === 1) return ground[0].rl;
    if (ch <= ground[0].ch) return ground[0].rl;
    for (let i = 0; i < ground.length - 1; i++)
      if (ch >= ground[i].ch && ch <= ground[i + 1].ch) {
        const L = ground[i + 1].ch - ground[i].ch || 1;
        return ground[i].rl + ((ch - ground[i].ch) / L) * (ground[i + 1].rl - ground[i].rl);
      }
    return ground[ground.length - 1].rl;
  };
  const elev = [...rows.map((r) => r.rl), ...survey.setups.map((u) => u.hi), ...survey.setups.map((u) => u.ground)];
  const lo = Math.min(...elev) - 0.6;
  const hi = Math.max(...elev) + 0.7;
  const X = (ch: number) => padL + ((ch - ch0) / (ch1 - ch0 || 1)) * (W - padL - padR);
  const Y = (z: number) => padT + (1 - (z - lo) / (hi - lo)) * (H - padT - padB);

  // Grid + RL axis.
  ctx.font = `600 10px ${MONO}`;
  ctx.textAlign = "right";
  const step = niceStep((hi - lo) / 5);
  for (let z = Math.ceil(lo / step) * step; z <= hi; z += step) {
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.beginPath();
    ctx.moveTo(padL, Y(z));
    ctx.lineTo(W - padR, Y(z));
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillText(z.toFixed(step < 1 ? 1 : 0), padL - 6, Y(z) + 3);
  }

  // Ground.
  const gx = [0, ...ground.map((g) => X(g.ch)), W];
  const gy = [Y(gAt(ch0)), ...ground.map((g) => Y(g.rl)), Y(gAt(ch1))];
  ctx.beginPath();
  gx.forEach((x, i) => (i ? ctx.lineTo(x, gy[i]) : ctx.moveTo(x, gy[i])));
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  const gg = ctx.createLinearGradient(0, padT, 0, H);
  gg.addColorStop(0, "rgba(140,112,72,0.45)");
  gg.addColorStop(1, "rgba(60,46,34,0.85)");
  ctx.fillStyle = gg;
  ctx.fill();
  ctx.beginPath();
  gx.forEach((x, i) => (i ? ctx.lineTo(x, gy[i]) : ctx.moveTo(x, gy[i])));
  ctx.strokeStyle = GROUND;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Formation grade.
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = "rgba(252,211,77,0.55)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(X(ch0), Y(s.fl0 + s.grade * ch0));
  ctx.lineTo(X(ch1), Y(s.fl0 + s.grade * ch1));
  ctx.stroke();
  ctx.setLineDash([]);

  // Overhead structures for inverted points.
  for (const r of rows.filter((x) => x.inverted)) {
    const x = X(r.ch);
    const y = Y(r.rl);
    ctx.fillStyle = "#4b4547";
    ctx.fillRect(x - 34, y - 12, 68, 12);
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.strokeRect(x - 34, y - 12, 68, 12);
    const base = Y(gAt(r.ch));
    if (ground.length > 1) {
      ctx.fillStyle = "#3a3436";
      ctx.fillRect(x - 34, y, 7, base - y);
      ctx.fillRect(x + 27, y, 7, base - y);
    }
    ctx.fillStyle = "#FF8A8D";
    ctx.font = `700 9px ${MONO}`;
    ctx.textAlign = "center";
    ctx.fillText("SOFFIT", x, y - 16);
  }

  // Lines of sight of every setup (faint), the active one bright.
  survey.setups.forEach((u, k) => {
    const on = k === s.sight.setup;
    const reach = rows.filter((r) => r.setupBS === k || r.setupOther === k).map((r) => r.ch);
    const a = Math.min(u.ch, ...reach);
    const b = Math.max(u.ch, ...reach);
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = on ? "rgba(255,107,111,0.75)" : "rgba(255,107,111,0.18)";
    ctx.lineWidth = on ? 1.4 : 1;
    ctx.beginPath();
    ctx.moveTo(X(a) - 8, Y(u.hi));
    ctx.lineTo(X(b) + 8, Y(u.hi));
    ctx.stroke();
    ctx.setLineDash([]);
    // Tripod + level.
    const x = X(u.ch);
    const top = Y(u.hi);
    const foot = Y(u.ground);
    ctx.strokeStyle = on ? "#F59E0B" : "rgba(245,158,11,0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, top + 5);
    ctx.lineTo(x - 9, foot);
    ctx.moveTo(x, top + 5);
    ctx.lineTo(x + 9, foot);
    ctx.moveTo(x, top + 5);
    ctx.lineTo(x, foot);
    ctx.stroke();
    ctx.fillStyle = on ? "#FCD34D" : "rgba(252,211,77,0.4)";
    ctx.beginPath();
    ctx.roundRect(x - 12, top - 4, 24, 8, 3);
    ctx.fill();
    ctx.fillStyle = on ? "#fff" : "rgba(255,255,255,0.4)";
    ctx.font = `700 9px ${MONO}`;
    ctx.textAlign = "center";
    ctx.fillText(`S${k + 1}`, x, foot + 12);
  });

  // Staffs and pegs.
  const hits: { idx: number; x: number; y: number }[] = [];
  const unit = Math.abs(Y(0) - Y(1)); // px per metre
  rows.forEach((r) => {
    const x = X(r.ch);
    const on = r.idx === s.active.idx;
    // Draw the staff up to just past where it's read (a full 4 m staff would fill the frame at this exaggeration).
    const len = (Math.max(...[r.bs, r.is, r.fs].map((v) => Math.abs(v ?? 0))) + 0.35) * unit;
    const base = Y(r.rl);
    const dir = r.inverted ? 1 : -1;
    ctx.fillStyle = on ? "#FFFFFF" : "rgba(255,255,255,0.55)";
    ctx.fillRect(x - 2.5, r.inverted ? base : base - len, 5, len);
    // E-pattern bands every 0.1 m.
    for (let m = 0; m < len / unit; m += 0.2) {
      ctx.fillStyle = on ? (Math.floor(m) % 2 ? "#0f1117" : "#E31E24") : "rgba(30,30,30,0.6)";
      ctx.fillRect(x - 2.5, base + dir * (m * unit) - (r.inverted ? 0 : unit * 0.1), 5, unit * 0.1);
    }
    ctx.fillStyle = on ? "#E31E24" : r.bs !== null && r.fs !== null ? "#7DD3FC" : GROUND;
    ctx.beginPath();
    ctx.arc(x, base, on ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `${on ? 700 : 600} 10px ${MONO}`;
    ctx.textAlign = "center";
    ctx.fillStyle = on ? "#fff" : "rgba(255,255,255,0.6)";
    const sameCh = rows.filter((o) => o.ch === r.ch);
    const off = sameCh.length > 1 ? (sameCh.indexOf(r) - 0.5) * 30 : 0;
    ctx.fillText(r.id, x + off, H - 22);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.font = `600 9px ${MONO}`;
    if (off <= 0) ctx.fillText(`${r.ch} m`, x, H - 9);
    hits.push({ idx: r.idx, x, y: base });
  });

  // The active sight.
  const u = survey.setups[s.sight.setup];
  const tx = X(rows[s.active.idx].ch);
  const ty = Y(u.hi);
  const ux = X(u.ch);
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  ctx.strokeStyle = "#FF6B6F";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ux, ty);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.fillStyle = `rgba(255,107,111,${0.35 + 0.4 * pulse})`;
  ctx.beginPath();
  ctx.arc(tx, ty, 7 + 3 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FF6B6F";
  ctx.beginPath();
  ctx.arc(tx, ty, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Reading under the line of sight at the staff, HI above it at the level - so they never collide.
  pill(ctx, tx, ty + 18, `${s.active.role} ${s.sight.reading < 0 ? "−" : ""}${Math.abs(s.sight.reading).toFixed(3)}`, "#FF8A8D", W, H);
  pill(ctx, ux, ty - 18, `HI ${u.hi.toFixed(3)}`, "#FCD34D", W, H);

  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.font = `600 10px ${MONO}`;
  ctx.textAlign = "left";
  ctx.fillText("RL (m)", 6, 16);
  ctx.textAlign = "right";
  ctx.fillText(`vertical scale ×${Math.round(unit / ((W - padL - padR) / (ch1 - ch0 || 1)))}`, W - padR, 16);
  return hits;
}

function draw3D(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  s: FieldState,
  cam: { yaw: number; pitch: number; zoom: number },
) {
  const { survey } = s;
  const rows = survey.rows;
  ctx.clearRect(0, 0, W, H);
  const bg = ctx.createRadialGradient(W / 2, H * 0.4, 10, W / 2, H / 2, Math.max(W, H) * 0.7);
  bg.addColorStop(0, "#26201f");
  bg.addColorStop(1, "#141011");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const ch0 = rows[0].ch;
  const ch1 = rows[rows.length - 1].ch;
  const ground = rows.filter((r) => !r.inverted);
  const gAt = (ch: number) => {
    if (ground.length === 1 || ch <= ground[0].ch) return ground[0].rl;
    for (let i = 0; i < ground.length - 1; i++)
      if (ch >= ground[i].ch && ch <= ground[i + 1].ch) {
        const L = ground[i + 1].ch - ground[i].ch || 1;
        return ground[i].rl + ((ch - ground[i].ch) / L) * (ground[i + 1].rl - ground[i].rl);
      }
    return ground[ground.length - 1].rl;
  };
  const base = Math.min(...ground.map((g) => g.rl));
  const ex = 3;
  const WX = (ch: number) => ((ch - ch0) / (ch1 - ch0 || 1) - 0.5) * 44;
  const WY = (rl: number) => (rl - base) * ex - 2;
  const P = (x: number, y: number, z: number) => {
    const cy = Math.cos(cam.yaw);
    const sy = Math.sin(cam.yaw);
    const rx = x * cy - z * sy;
    const rz = x * sy + z * cy;
    const cp = Math.cos(cam.pitch);
    const sp = Math.sin(cam.pitch);
    const ry = y * cp - rz * sp;
    const depth = y * sp + rz * cp;
    const k = (Math.min(W * 0.62, H) * 0.024 * cam.zoom * 520) / Math.max(120, 420 + depth);
    return { x: W / 2 + rx * k, y: H * 0.56 - ry * k, d: depth };
  };

  // Terrain mesh, far to near.
  const nx = 26;
  const nz = 12;
  const pts: { x: number; y: number; d: number; rl: number; z: number }[][] = [];
  for (let i = 0; i <= nx; i++) {
    const wx = (i / nx - 0.5) * 48;
    const ch = Math.max(ch0, Math.min(ch1, ch0 + (wx / 44 + 0.5) * (ch1 - ch0)));
    const c = gAt(ch);
    const row: (typeof pts)[number] = [];
    for (let j = 0; j <= nz; j++) {
      const wz = (j / nz - 0.5) * 26;
      const lat = Math.max(0, Math.abs(wz) - 2.4);
      const rl = c + (Math.sin(wx * 0.22 + wz * 0.28) * 0.3 + Math.cos(wx * 0.15 - wz * 0.32) * 0.2) * (lat / 7) + lat * lat * 0.012;
      const p = P(wx, WY(rl), wz);
      row.push({ ...p, rl, z: wz });
    }
    pts.push(row);
  }
  const quads: {
    q: (typeof pts)[number][number][];
    d: number;
    road: boolean;
    rl: number;
  }[] = [];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const q = [pts[i][j], pts[i + 1][j], pts[i + 1][j + 1], pts[i][j + 1]];
      quads.push({
        q,
        d: q.reduce((a, p) => a + p.d, 0) / 4,
        road: Math.abs((q[0].z + q[2].z) / 2) < 2.2,
        rl: q.reduce((a, p) => a + p.rl, 0) / 4,
      });
    }
  quads.sort((a, b) => b.d - a.d);
  const span = Math.max(1, Math.max(...ground.map((g) => g.rl)) - base + 1);
  for (const q of quads) {
    const n = Math.max(0, Math.min(1, (q.rl - base) / span));
    ctx.beginPath();
    q.q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = q.road
      ? "rgba(80,72,70,0.9)"
      : `rgba(${Math.round(90 + n * 90)},${Math.round(80 + n * 60)},${Math.round(56 + n * 20)},0.85)`;
    ctx.fill();
    ctx.strokeStyle = q.road ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.05)";
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  // Formation ribbon.
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = "rgba(252,211,77,0.7)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  const a = P(WX(ch0), WY(s.fl0 + s.grade * ch0), 0);
  const b = P(WX(ch1), WY(s.fl0 + s.grade * ch1), 0);
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Staffs.
  const hits: { idx: number; x: number; y: number }[] = [];
  rows.forEach((r) => {
    const on = r.idx === s.active.idx;
    const x = WX(r.ch);
    const z = rows.filter((o) => o.ch === r.ch).indexOf(r) * 1.4;
    if (r.inverted) {
      const y = WY(r.rl);
      const c = [P(x - 2, y, -3.5), P(x + 2, y, -3.5), P(x + 2, y, 3.5), P(x - 2, y, 3.5)];
      ctx.beginPath();
      c.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
      ctx.fillStyle = "rgba(110,100,102,0.9)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.stroke();
      const t1 = P(x, y, z);
      const t2 = P(x, y - (Math.abs(r.is ?? r.bs ?? r.fs ?? 2) + 0.35) * ex, z);
      ctx.strokeStyle = on ? "#fff" : "rgba(255,255,255,0.6)";
      ctx.lineWidth = on ? 4 : 2.5;
      ctx.beginPath();
      ctx.moveTo(t1.x, t1.y);
      ctx.lineTo(t2.x, t2.y);
      ctx.stroke();
      hits.push({ idx: r.idx, x: t2.x, y: t2.y });
    } else {
      const p0 = P(x, WY(r.rl), z);
      const p1 = P(x, WY(r.rl) + (Math.max(...[r.bs, r.is, r.fs].map((v) => Math.abs(v ?? 0))) + 0.35) * ex, z);
      ctx.strokeStyle = on ? "#fff" : "rgba(255,255,255,0.6)";
      ctx.lineWidth = on ? 4 : 2.5;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      ctx.fillStyle = on ? "#E31E24" : r.bs !== null && r.fs !== null ? "#7DD3FC" : GROUND;
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, on ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      hits.push({ idx: r.idx, x: p0.x, y: p0.y });
    }
    const lp = P(x, WY(r.inverted ? gAt(r.ch) : r.rl), z);
    ctx.font = `${on ? 700 : 600} 10px ${MONO}`;
    ctx.textAlign = "center";
    ctx.fillStyle = on ? "#fff" : "rgba(255,255,255,0.7)";
    ctx.fillText(r.id, lp.x, lp.y + 15);
  });

  // Active level and its line of sight.
  const u = survey.setups[s.sight.setup];
  const head = P(WX(u.ch), WY(u.hi), 0);
  ctx.strokeStyle = "#F59E0B";
  ctx.lineWidth = 2;
  for (const [dx, dz] of [
    [-0.8, -0.8],
    [0.9, 0],
    [-0.8, 0.8],
  ]) {
    const f = P(WX(u.ch) + dx, WY(u.ground), dz);
    ctx.beginPath();
    ctx.moveTo(head.x, head.y);
    ctx.lineTo(f.x, f.y);
    ctx.stroke();
  }
  const target = rows[s.active.idx];
  const tz = rows.filter((o) => o.ch === target.ch).indexOf(target) * 1.4;
  const hitP = P(WX(target.ch), WY(u.hi), tz);
  ctx.strokeStyle = "#FF6B6F";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(head.x, head.y);
  ctx.lineTo(hitP.x, hitP.y);
  ctx.stroke();
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  ctx.fillStyle = `rgba(255,107,111,${0.4 + 0.4 * pulse})`;
  ctx.beginPath();
  ctx.arc(hitP.x, hitP.y, 5 + 2 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FCD34D";
  ctx.beginPath();
  ctx.arc(head.x, head.y, 5, 0, Math.PI * 2);
  ctx.fill();
  pill(
    ctx,
    hitP.x,
    hitP.y - 18,
    `${s.active.role} ${s.sight.reading < 0 ? "−" : ""}${Math.abs(s.sight.reading).toFixed(3)}`,
    "#FF8A8D",
    W,
    H,
  );
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.font = `600 10px ${MONO}`;
  ctx.textAlign = "left";
  ctx.fillText(`heights exaggerated ×${ex}`, 10, 16);
  return hits;
}

/** The telescope's view: an E-pattern staff behind the cross-hairs. */
function drawEyepiece(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, reading: number) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#1b1d24";
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2;
  const cy = H / 2;
  const inv = reading < 0;
  const r = Math.abs(reading);
  const ppm = 330; // px per metre at this magnification
  const sw = 40;
  const shimmer = Math.sin(t * 2.3) * 0.4;
  ctx.save();
  if (inv) {
    ctx.translate(cx, cy);
    ctx.scale(1, -1);
    ctx.translate(-cx, -cy);
  }
  ctx.fillStyle = "#f6f3ea";
  ctx.fillRect(cx - sw / 2, 0, sw, H);
  for (let cm = Math.floor((r - 0.3) * 100); cm <= Math.ceil((r + 0.3) * 100); cm++) {
    if (cm < 0) continue;
    const y = cy - (cm / 100 - r) * ppm + shimmer;
    const red = Math.floor(cm / 100) % 2 === 1;
    const col = red ? "#d32626" : "#111";
    const m = cm % 10;
    // E pattern: 5 cm block per decimetre with 1 cm teeth.
    if (m < 5) {
      ctx.fillStyle = col;
      // The spine of the "E" for 5 cm, with a 1 cm tooth at 0, 2 and 4 cm.
      ctx.fillRect(cx - sw / 2 + 3, y - ppm / 100, 5, ppm / 100);
      if (m % 2 === 0) ctx.fillRect(cx - sw / 2 + 3, y - ppm / 100, sw / 2 - 3, ppm / 100);
    }
    if (m === 0) {
      ctx.fillStyle = col;
      ctx.font = `700 13px ${MONO}`;
      ctx.textAlign = "left";
      ctx.save();
      ctx.translate(cx + 4, y - 2);
      if (inv) ctx.scale(1, -1);
      ctx.fillText(`${Math.floor(cm / 10)}`, 0, 0);
      ctx.restore();
    }
  }
  ctx.restore();
  // Cross-hairs and stadia hairs.
  ctx.strokeStyle = "rgba(20,20,20,0.9)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(6, cy);
  ctx.lineTo(W - 6, cy);
  ctx.moveTo(cx, 6);
  ctx.lineTo(cx, H - 6);
  ctx.moveTo(cx - 16, cy - 26);
  ctx.lineTo(cx + 16, cy - 26);
  ctx.moveTo(cx - 16, cy + 26);
  ctx.lineTo(cx + 16, cy + 26);
  ctx.stroke();
  // Vignette.
  const v = ctx.createRadialGradient(cx, cy, W * 0.3, cx, cy, W * 0.52);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.75)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

function drawProfile(ctx: CanvasRenderingContext2D, W: number, H: number, ew: Earthwork) {
  ctx.clearRect(0, 0, W, H);
  const sec = ew.sections;
  if (sec.length < 2) return;
  const padL = 50;
  const padR = 18;
  const padT = 26;
  const padB = 30;
  const ch0 = sec[0].ch;
  const ch1 = sec[sec.length - 1].ch;
  const all = sec.flatMap((s) => [s.gl, s.fl]);
  const lo = Math.min(...all) - 0.4;
  const hi = Math.max(...all) + 0.5;
  const X = (ch: number) => padL + ((ch - ch0) / (ch1 - ch0 || 1)) * (W - padL - padR);
  const Y = (z: number) => padT + (1 - (z - lo) / (hi - lo)) * (H - padT - padB);
  ctx.font = `600 10px ${MONO}`;
  ctx.textAlign = "right";
  const step = niceStep((hi - lo) / 4);
  for (let z = Math.ceil(lo / step) * step; z <= hi; z += step) {
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.beginPath();
    ctx.moveTo(padL, Y(z));
    ctx.lineTo(W - padR, Y(z));
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillText(z.toFixed(step < 1 ? 1 : 0), padL - 6, Y(z) + 3);
  }
  // Cut / fill fills between ground and formation, split at grade points.
  for (let i = 0; i < sec.length - 1; i++) {
    const a = sec[i];
    const b = sec[i + 1];
    if (b.ch === a.ch) continue;
    const parts: [number, number, number, number, number, number][] = [];
    if (a.depth * b.depth >= 0) parts.push([a.ch, a.gl, a.fl, b.ch, b.gl, b.fl]);
    else {
      const t = Math.abs(a.depth) / (Math.abs(a.depth) + Math.abs(b.depth));
      const mc = a.ch + t * (b.ch - a.ch);
      const mz = a.gl + t * (b.gl - a.gl);
      parts.push([a.ch, a.gl, a.fl, mc, mz, mz], [mc, mz, mz, b.ch, b.gl, b.fl]);
    }
    for (const [c1, g1, f1, c2, g2, f2] of parts) {
      ctx.beginPath();
      ctx.moveTo(X(c1), Y(g1));
      ctx.lineTo(X(c2), Y(g2));
      ctx.lineTo(X(c2), Y(f2));
      ctx.lineTo(X(c1), Y(f1));
      ctx.closePath();
      ctx.fillStyle = g1 + g2 - f1 - f2 >= 0 ? "rgba(255,107,111,0.35)" : "rgba(56,189,248,0.3)";
      ctx.fill();
    }
  }
  ctx.beginPath();
  sec.forEach((s, i) => (i ? ctx.lineTo(X(s.ch), Y(s.gl)) : ctx.moveTo(X(s.ch), Y(s.gl))));
  ctx.strokeStyle = GROUND;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(X(ch0), Y(sec[0].fl));
  ctx.lineTo(X(ch1), Y(sec[sec.length - 1].fl));
  ctx.strokeStyle = "#FCD34D";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.setLineDash([]);
  sec.forEach((s, i) => {
    if (i > 0 && s.ch === sec[i - 1].ch) return;
    const x = X(s.ch);
    ctx.fillStyle = GROUND;
    ctx.beginPath();
    ctx.arc(x, Y(s.gl), 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `700 9.5px ${MONO}`;
    ctx.textAlign = "center";
    ctx.fillStyle = s.depth >= 0 ? "#FF8A8D" : "#7DD3FC";
    ctx.fillText(`${s.depth >= 0 ? "+" : "−"}${Math.abs(s.depth).toFixed(2)}`, x, Math.min(Y(s.gl), Y(s.fl)) - 7);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = `600 10px ${MONO}`;
    ctx.fillText(`${s.ch}`, x, H - 10);
  });
  for (const g of ew.gradePoints) {
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(X(g), padT);
    ctx.lineTo(X(g), H - padB);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.textAlign = "left";
  ctx.fillText("RL (m) · chainage (m)", 6, 14);
}

function pill(ctx: CanvasRenderingContext2D, cx: number, cy: number, text: string, color: string, W: number, H: number) {
  ctx.font = `700 10.5px ${MONO}`;
  const w = ctx.measureText(text).width + 14;
  const h = 18;
  const x = Math.min(Math.max(cx - w / 2, 4), W - w - 4);
  const y = Math.min(Math.max(cy - h / 2, 4), H - h - 4);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fillStyle = "rgba(20,17,18,0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
  ctx.textBaseline = "alphabetic";
}

function niceStep(raw: number) {
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}
