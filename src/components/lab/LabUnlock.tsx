"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { GA_EVENTS, track } from "@/lib/track";

/**
 * Unlocking a Concept Lab extra (step-by-step solutions, lab report, exam
 * mode, fault lab) with a name and phone number.
 *
 * Asked once per device: after that every extra in every lab is open, and
 * each new lab/extra a student opens is still recorded as a lab lead in the
 * background with the details they gave. Stored in localStorage, read inside
 * try/catch - in a private window it simply asks again.
 */

export type LabExtra = "solutions" | "report" | "exam" | "fault";

const KEY = "acumen-lab-student";
const SEEN = "acumen-lab-unlocks";

interface Student {
  full_name: string;
  phone: string;
  branch: string;
}

function readStudent(): Student | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Student) : null;
  } catch {
    return null;
  }
}

function record(lab: string, extra: LabExtra, s: Student) {
  // One lead row per lab + extra, so the team sees what each student studied.
  let seen: string[] = [];
  try {
    seen = JSON.parse(window.localStorage.getItem(SEEN) || "[]");
  } catch {
    /* ignore */
  }
  const tag = `${lab}:${extra}`;
  if (seen.includes(tag)) return Promise.resolve(true);
  return fetch("/api/lab-lead", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...s, lab, unlocked: extra }),
  })
    .then((r) => {
      if (r.ok) {
        track(GA_EVENTS.leadLab);
        try {
          window.localStorage.setItem(SEEN, JSON.stringify([...seen, tag]));
        } catch {
          /* ignore */
        }
      }
      return r.ok;
    })
    .catch(() => false);
}

/** Whether this device has unlocked the extras, and a way to ask. */
export function useLabUnlock(lab: string, extra: LabExtra) {
  const [student, setStudent] = useState<Student | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => setStudent(readStudent()), []);

  const request = useCallback(() => {
    const s = readStudent();
    if (s) {
      setStudent(s);
      void record(lab, extra, s);
    } else setOpen(true);
  }, [lab, extra]);

  const modal = open ? (
    <UnlockModal
      extra={extra}
      onClose={() => setOpen(false)}
      onDone={(s) => {
        try {
          window.localStorage.setItem(KEY, JSON.stringify(s));
        } catch {
          /* still unlocked for this visit */
        }
        setStudent(s);
        setOpen(false);
        return record(lab, extra, s);
      }}
    />
  ) : null;

  return { unlocked: Boolean(student), request, modal };
}

const WHAT: Record<LabExtra, string> = {
  solutions: "step-by-step solutions",
  report: "your lab report",
  exam: "GATE exam mode",
  fault: "the fault lab",
};

const BRANCHES = ["Civil", "Mechanical", "Electrical", "Electronics & Communication", "Computer Science", "Chemical", "Other"];

function UnlockModal({
  extra,
  onClose,
  onDone,
}: {
  extra: LabExtra;
  onClose: () => void;
  onDone: (s: Student) => Promise<boolean>;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [branch, setBranch] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const trapRef = useRef<HTMLDivElement>(null);
  useFocusTrap(trapRef, true, onClose);

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    if (name.trim().length < 2) return setError("Please enter your name.");
    if (!/^[6-9]\d{9}$/.test(digits)) return setError("Please enter a valid 10-digit mobile number.");
    setError("");
    setBusy(true);
    await onDone({ full_name: name.trim(), phone: digits, branch });
    setBusy(false);
  }

  return createPortal(
    <div className="fixed inset-0 z-[90] grid place-items-center bg-black/70 p-4 backdrop-blur-sm animate-fadeIn" onMouseDown={onClose}>
      <div
        ref={trapRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lab-unlock-title"
        onMouseDown={(e) => e.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-3xl bg-[#1c1819] p-6 text-white shadow-[0_40px_120px_-30px_rgba(227,30,36,0.6)] ring-1 ring-white/10 animate-pop sm:p-7"
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-red/25 blur-3xl" />
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white/70 hover:text-white">
          ✕
        </button>
        <p className="relative text-[11px] font-bold uppercase tracking-[0.16em] text-red">Free · one step</p>
        <h2 id="lab-unlock-title" className="relative mt-2 font-display text-2xl font-extrabold leading-tight">
          Unlock {WHAT[extra]}
        </h2>
        <p className="relative mt-2 text-sm leading-relaxed text-white/65">
          Tell us who you are and every extra in the Concept Lab opens on this device - solutions, lab reports and
          exam mode. No password, no spam.
        </p>
        <form onSubmit={submit} className="relative mt-5 space-y-3" noValidate>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            autoComplete="name"
            className="h-12 w-full rounded-xl bg-white/[0.06] px-4 text-[15px] text-white ring-1 ring-white/15 placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-red/70"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile number"
            inputMode="tel"
            autoComplete="tel"
            className="h-12 w-full rounded-xl bg-white/[0.06] px-4 text-[15px] text-white ring-1 ring-white/15 placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-red/70"
          />
          <select
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            className="h-12 w-full rounded-xl bg-white/[0.06] px-4 text-[15px] text-white ring-1 ring-white/15 focus:outline-none focus:ring-2 focus:ring-red/70 [&>option]:text-charcoal"
          >
            <option value="">Your branch (optional)</option>
            {BRANCHES.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
          {error && (
            <p role="alert" className="text-sm font-semibold text-[#FF8A8D]">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
            {busy ? "Unlocking…" : "Unlock now"}
          </button>
          <p className="text-center text-[11px] text-white/40">
            Our team may call once to help with your preparation. See our{" "}
            <a href="/privacy" className="underline hover:text-white/70">
              privacy policy
            </a>
            .
          </p>
        </form>
      </div>
    </div>,
    document.body,
  );
}
