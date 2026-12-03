/**
 * Expression evaluator for the lab's GATE-style virtual calculator. A small
 * recursive-descent parser - no eval/Function - so any typed text is safe.
 *
 *   expr   := term (('+' | '−') term)*
 *   term   := unary (('×' | '÷') unary | implicit-multiply power)*
 *   unary  := ('−' | '+') unary | power
 *   power  := postfix ('^' unary)?           (right-associative)
 *   postfix:= primary ('!' | '²')*
 *   primary:= number | 'π' | 'e' | 'Ans' | func '(' expr ')' | '(' expr ')'
 */

export type AngleMode = "deg" | "rad";

const FUNCS = ["asin", "acos", "atan", "sinh", "cosh", "tanh", "sin", "cos", "tan", "log", "ln", "sqrt", "cbrt", "abs", "exp"] as const;
type Fn = (typeof FUNCS)[number];

type Tok = { t: "num"; v: number } | { t: "op"; v: string } | { t: "fn"; v: Fn } | { t: "const"; v: "pi" | "e" | "ans" };

function tokenize(src: string): Tok[] {
  const s = src.replace(/\s+/g, "").replace(/\*/g, "×").replace(/\//g, "÷").replace(/-/g, "−").replace(/√/g, "sqrt").replace(/∛/g, "cbrt");
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    const num = /^(\d+\.?\d*|\.\d+)(E[−+]?\d+)?/.exec(s.slice(i));
    if (num) {
      out.push({ t: "num", v: Number(num[0].replace("−", "-")) });
      i += num[0].length;
      continue;
    }
    if ("+−×÷^()!²".includes(c)) {
      out.push({ t: "op", v: c });
      i++;
      continue;
    }
    if (c === "π") {
      out.push({ t: "const", v: "pi" });
      i++;
      continue;
    }
    const rest = s.slice(i);
    if (rest.startsWith("Ans")) {
      out.push({ t: "const", v: "ans" });
      i += 3;
      continue;
    }
    const fn = FUNCS.find((f) => rest.startsWith(f));
    if (fn) {
      out.push({ t: "fn", v: fn });
      i += fn.length;
      continue;
    }
    if (c === "e") {
      out.push({ t: "const", v: "e" });
      i++;
      continue;
    }
    throw new Error("Syntax error");
  }
  return out;
}

function factorial(n: number) {
  if (n < 0 || !Number.isInteger(n) || n > 170) throw new Error("Math error");
  let r = 1;
  for (let k = 2; k <= n; k++) r *= k;
  return r;
}

export function evaluate(src: string, mode: AngleMode = "deg", ans = 0): number {
  const toks = tokenize(src);
  let i = 0;
  const peek = () => toks[i];
  const isOp = (v: string) => peek()?.t === "op" && peek()!.v === v;
  const toRad = (x: number) => (mode === "deg" ? (x * Math.PI) / 180 : x);
  const fromRad = (x: number) => (mode === "deg" ? (x * 180) / Math.PI : x);

  const apply = (f: Fn, x: number): number => {
    switch (f) {
      case "sin": return Math.sin(toRad(x));
      case "cos": return Math.cos(toRad(x));
      case "tan": {
        const c = Math.cos(toRad(x));
        if (Math.abs(c) < 1e-15) throw new Error("Math error");
        return Math.tan(toRad(x));
      }
      case "asin": if (Math.abs(x) > 1) throw new Error("Math error"); return fromRad(Math.asin(x));
      case "acos": if (Math.abs(x) > 1) throw new Error("Math error"); return fromRad(Math.acos(x));
      case "atan": return fromRad(Math.atan(x));
      case "sinh": return Math.sinh(x);
      case "cosh": return Math.cosh(x);
      case "tanh": return Math.tanh(x);
      case "log": if (x <= 0) throw new Error("Math error"); return Math.log10(x);
      case "ln": if (x <= 0) throw new Error("Math error"); return Math.log(x);
      case "sqrt": if (x < 0) throw new Error("Math error"); return Math.sqrt(x);
      case "cbrt": return Math.cbrt(x);
      case "abs": return Math.abs(x);
      case "exp": return Math.exp(x);
    }
  };

  function primary(): number {
    const tk = peek();
    if (!tk) throw new Error("Syntax error");
    if (tk.t === "num") { i++; return tk.v; }
    if (tk.t === "const") { i++; return tk.v === "pi" ? Math.PI : tk.v === "e" ? Math.E : ans; }
    if (tk.t === "fn") {
      i++;
      if (!isOp("(")) throw new Error("Syntax error");
      i++;
      const v = expr();
      if (isOp(")")) i++; // tolerate a missing final bracket, like most calculators
      return apply(tk.v, v);
    }
    if (isOp("(")) {
      i++;
      const v = expr();
      if (isOp(")")) i++;
      return v;
    }
    throw new Error("Syntax error");
  }
  function postfix(): number {
    let v = primary();
    while (isOp("!") || isOp("²")) {
      v = peek()!.v === "!" ? factorial(v) : v * v;
      i++;
    }
    return v;
  }
  // Unary minus binds looser than '^' (−2^2 = −4) but the exponent may carry its own sign (2^−1).
  function power(): number {
    const b = postfix();
    if (isOp("^")) { i++; return Math.pow(b, unary()); }
    return b;
  }
  function unary(): number {
    if (isOp("−")) { i++; return -unary(); }
    if (isOp("+")) { i++; return unary(); }
    return power();
  }
  const startsOperand = () => {
    const tk = peek();
    return !!tk && (tk.t === "num" || tk.t === "const" || tk.t === "fn" || (tk.t === "op" && tk.v === "("));
  };
  function term(): number {
    let v = unary();
    for (;;) {
      if (isOp("×")) { i++; v *= unary(); }
      else if (isOp("÷")) {
        i++;
        const d = unary();
        if (d === 0) throw new Error("Math error");
        v /= d;
      } else if (startsOperand()) v *= power(); // 2π, 3(4), 2sin(30)
      else return v;
    }
  }
  function expr(): number {
    let v = term();
    for (;;) {
      if (isOp("+")) { i++; v += term(); }
      else if (isOp("−")) { i++; v -= term(); }
      else return v;
    }
  }

  const v = expr();
  if (i !== toks.length) throw new Error("Syntax error");
  if (!Number.isFinite(v)) throw new Error("Math error");
  return v;
}

/** Display like a calculator: up to 10 significant digits, exponent form when needed. */
export function formatCalc(v: number): string {
  if (v === 0) return "0";
  const a = Math.abs(v);
  if (a >= 1e10 || a < 1e-6) return v.toExponential(6).replace(/\.?0+e/, "e");
  return String(Number(v.toPrecision(10)));
}
