"use client";

import { useEffect, useRef, useState } from "react";
import { evaluate, formatCalc, type AngleMode } from "@/lib/lab/calc";

/**
 * A floating scientific calculator laid out like the GATE virtual
 * calculator: type with the keys or the keyboard, Deg/Rad switch, Ans and
 * one memory. Drag it by the title bar. Evaluation is a safe parser
 * (src/lib/lab/calc.ts), never eval.
 */
export default function GateCalculator({ onClose }: { onClose: () => void }) {
  const [expr, setExpr] = useState("");
  const [shown, setShown] = useState("0");
  const [ans, setAns] = useState(0);
  const [mem, setMem] = useState(0);
  const [mode, setMode] = useState<AngleMode>("deg");
  const [inv, setInv] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  // Start bottom-right on desktop; on phones it docks to the bottom.
  useEffect(() => {
    if (window.innerWidth >= 640) setPos({ x: Math.max(8, window.innerWidth - 430), y: Math.max(80, window.innerHeight - 580) });
  }, []);

  function run() {
    if (!expr.trim()) return;
    try {
      const v = evaluate(expr, mode, ans);
      setAns(v);
      setShown(formatCalc(v));
    } catch (e) {
      setShown(e instanceof Error ? e.message : "Error");
    }
  }
  const put = (s: string) => setExpr((e) => e + s);

  // Keyboard input while the calculator is open (ignored while typing in a form field).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      // Any text field (including the calculator's own) handles its own typing.
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key;
      if (/^[0-9.]$/.test(k)) put(k);
      else if (k === "+") put("+");
      else if (k === "-") put("−");
      else if (k === "*") put("×");
      else if (k === "/") { e.preventDefault(); put("÷"); }
      else if (k === "^") put("^");
      else if (k === "(" || k === ")") put(k);
      else if (k === "Enter" || k === "=") { e.preventDefault(); run(); }
      else if (k === "Backspace") setExpr((x) => x.slice(0, -1));
      else if (k === "Escape") onClose();
      else return;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const fn = (a: string, b: string) => (inv ? b : a);
  const keys: [string, () => void, string?][][] = [
    [
      [fn("sin", "sin⁻¹"), () => { put(inv ? "asin(" : "sin("); setInv(false); }],
      [fn("cos", "cos⁻¹"), () => { put(inv ? "acos(" : "cos("); setInv(false); }],
      [fn("tan", "tan⁻¹"), () => { put(inv ? "atan(" : "tan("); setInv(false); }],
      [fn("log", "10ˣ"), () => { put(inv ? "10^(" : "log("); setInv(false); }],
      [fn("ln", "eˣ"), () => { put(inv ? "exp(" : "ln("); setInv(false); }],
    ],
    [
      [fn("sinh", "x!"), () => { put(inv ? "!" : "sinh("); setInv(false); }],
      [fn("cosh", "|x|"), () => { put(inv ? "abs(" : "cosh("); setInv(false); }],
      [fn("tanh", "∛"), () => { put(inv ? "cbrt(" : "tanh("); setInv(false); }],
      ["√", () => put("√(")],
      ["x²", () => put("²")],
    ],
    [
      ["xʸ", () => put("^")],
      ["1/x", () => put("^(−1)")],
      ["π", () => put("π")],
      ["e", () => put("e")],
      ["EXP", () => put("E")],
    ],
    [
      ["7", () => put("7"), "n"], ["8", () => put("8"), "n"], ["9", () => put("9"), "n"],
      ["(", () => put("(")], [")", () => put(")")],
    ],
    [
      ["4", () => put("4"), "n"], ["5", () => put("5"), "n"], ["6", () => put("6"), "n"],
      ["×", () => put("×"), "o"], ["÷", () => put("÷"), "o"],
    ],
    [
      ["1", () => put("1"), "n"], ["2", () => put("2"), "n"], ["3", () => put("3"), "n"],
      ["+", () => put("+"), "o"], ["−", () => put("−"), "o"],
    ],
    [
      ["0", () => put("0"), "n"], [".", () => put("."), "n"], ["Ans", () => put("Ans")],
      ["±", () => setExpr((x) => (x.startsWith("−(") && x.endsWith(")") ? x.slice(2, -1) : `−(${x})`))],
      ["=", run, "eq"],
    ],
  ];

  return (
    <div
      ref={box}
      role="dialog"
      aria-label="Scientific calculator"
      className="fixed inset-x-2 bottom-2 z-[130] select-none rounded-2xl bg-[#1d1a1b] p-3 text-white shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/15 sm:inset-x-auto sm:bottom-auto sm:w-[340px]"
      style={pos ? { left: pos.x, top: pos.y } : undefined}
    >
      <div
        className="flex cursor-move items-center justify-between gap-2 pb-2"
        onPointerDown={(e) => {
          if (!pos) return;
          drag.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          setPos({
            x: Math.min(Math.max(0, e.clientX - drag.current.dx), window.innerWidth - 340),
            y: Math.min(Math.max(0, e.clientY - drag.current.dy), window.innerHeight - 80),
          });
        }}
        onPointerUp={() => (drag.current = null)}
      >
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/55">Scientific calculator</p>
        <button type="button" onClick={onClose} aria-label="Close calculator" className="grid h-7 w-7 place-items-center rounded-full bg-white/10 text-sm hover:bg-white/20">
          ✕
        </button>
      </div>

      <div className="rounded-xl bg-[#c9d4c2] px-3 py-2 font-mono text-[#16210f]">
        <input
          aria-label="Expression"
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.stopPropagation();
              run();
            }
          }}
          className="w-full bg-transparent text-right text-[13px] outline-none"
          placeholder=" "
        />
        <p className="truncate text-right text-2xl font-bold tabular-nums" aria-live="polite">
          {shown}
        </p>
      </div>

      <div className="mt-2 flex items-center gap-1.5 text-[11px] font-bold">
        <button type="button" onClick={() => setInv((v) => !v)} className={`rounded-md px-2 py-1 ${inv ? "bg-amber-300 text-charcoal" : "bg-white/10"}`}>
          INV
        </button>
        <div className="flex overflow-hidden rounded-md ring-1 ring-white/15">
          {(["deg", "rad"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className={`px-2 py-1 uppercase ${mode === m ? "bg-red text-white" : "bg-white/5 text-white/70"}`}>
              {m}
            </button>
          ))}
        </div>
        <span className="ml-auto flex gap-1">
          <button type="button" onClick={() => setMem(0)} className="rounded-md bg-white/10 px-1.5 py-1">MC</button>
          <button type="button" onClick={() => put(formatCalc(mem).replace("-", "−"))} className="rounded-md bg-white/10 px-1.5 py-1">MR</button>
          <button type="button" onClick={() => setMem((m) => m + ans)} className="rounded-md bg-white/10 px-1.5 py-1">M+</button>
        </span>
      </div>

      <div className="mt-2 grid grid-cols-5 gap-1.5">
        <button type="button" onClick={() => setExpr((x) => x.slice(0, -1))} className="col-span-2 rounded-lg bg-white/10 py-2 text-xs font-bold hover:bg-white/20">
          ⌫ Back
        </button>
        <button
          type="button"
          onClick={() => {
            setExpr("");
            setShown("0");
          }}
          className="col-span-3 rounded-lg bg-red/80 py-2 text-xs font-bold hover:bg-red"
        >
          C
        </button>
        {keys.flat().map(([label, act, kind], i) => (
          <button
            key={i}
            type="button"
            onClick={act}
            className={`rounded-lg py-2 text-[12.5px] font-bold transition-colors ${
              kind === "n" ? "bg-white/[0.14] hover:bg-white/25" : kind === "o" ? "bg-white/[0.08] text-amber-200 hover:bg-white/20" : kind === "eq" ? "bg-red hover:bg-red/80" : "bg-white/[0.05] text-white/85 hover:bg-white/15"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
