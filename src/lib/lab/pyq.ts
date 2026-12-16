/**
 * GATE previous-year questions (PYQs) shown under a Concept Lab.
 *
 * Every question here is taken from the official question paper published on
 * the GATE 2027 website (gate2027.iitm.ac.in/download), with the answer from
 * the official answer key for that paper. Each solution was worked through and
 * checked against the key before being added. Questions that depend on a
 * figure the lab can't show are left out. A question that can't be traced to
 * an official paper must never be labelled a PYQ.
 */

export type PyqType = "MCQ" | "MSQ" | "NAT";

export interface Pyq {
  id: string;
  /** e.g. "GATE 2025 · CE (Set 1) · Q.60". */
  source: string;
  year: number;
  type: PyqType;
  marks: 1 | 2;
  /** The question, as printed (figure references reworded where the figure only illustrated the text). */
  question: string;
  options?: { key: "A" | "B" | "C" | "D"; text: string }[];
  /** MCQ: one letter. MSQ: every correct letter. NAT: the accepted range from the official key. */
  answer: { letters: string[] } | { min: number; max: number; unit?: string };
  /** Worked solution, one step per line. Unlocked with name + phone. */
  solution: string[];
  /** Values to load into the simulator for this question, if it maps onto it. */
  load?: Record<string, number>;
  loadLabel?: string;
}

export function isCorrect(p: Pyq, response: string[] | number | null): boolean {
  if (response === null) return false;
  if ("letters" in p.answer) {
    const want = [...p.answer.letters].sort().join(",");
    const got = (Array.isArray(response) ? response : []).slice().sort().join(",");
    return want === got;
  }
  const v = typeof response === "number" ? response : NaN;
  return v >= p.answer.min && v <= p.answer.max;
}

export function answerText(p: Pyq): string {
  if ("letters" in p.answer) return p.answer.letters.join(", ");
  const { min, max, unit } = p.answer;
  return `${min === max ? min : `${min} to ${max}`}${unit ? ` ${unit}` : ""}`;
}

/** The paper a question came from: "GATE 2024 · EC · Q.12" -> "EC". */
export function pyqBranch(p: Pyq): string {
  return p.source.split("·")[1]?.trim().split(/\s+/)[0] ?? "";
}

/**
 * What a set of questions covers - branches in paper order and the year
 * span - for headings like "GATE EE & EC questions, 2022-2026".
 */
export function pyqSummary(items: Pyq[]): { branches: string[]; from: number; to: number; count: number } {
  const order = ["EE", "EC", "CE", "ME", "CH", "IN", "CS"];
  const branches = [...new Set(items.map(pyqBranch).filter(Boolean))].sort(
    (a, b) => (order.indexOf(a) + 99) % 99 - (order.indexOf(b) + 99) % 99,
  );
  const years = items.map((p) => p.year);
  return { branches, from: Math.min(...years), to: Math.max(...years), count: items.length };
}

/** "EE & EC", "EE, EC & CE". */
export function joinBranches(b: string[]): string {
  return b.length <= 1 ? b.join("") : `${b.slice(0, -1).join(", ")} & ${b[b.length - 1]}`;
}
