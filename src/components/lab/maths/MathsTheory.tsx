import { Article, Formula, H2, P, Traps } from "../TheoryKit";

/**
 * The written theory under each Engineering Mathematics chapter lab:
 * the results GATE uses, a worked example in the GATE style, and the traps
 * that cost marks. Server-rendered (it's the indexable part of the page).
 */

export function LinearAlgebraTheory() {
  return (
    <Article>
      <H2>Vector spaces, basis and independence</H2>
      <P>
        Vectors v₁ … vₖ are <b>linearly independent</b> if c₁v₁ + … + cₖvₖ = 0 forces every cᵢ = 0. A <b>basis</b> is an
        independent set that spans the space; every basis of ℝⁿ has exactly n vectors. For n vectors in ℝⁿ, independent ⇔ the
        matrix with them as columns has det ≠ 0.
      </P>
      <Formula>
        <p>More than n vectors in ℝⁿ are always dependent · any set containing 0 is dependent</p>
        <p>Coordinates of w in a basis v₁, v₂: solve [v₁ v₂]c = w (Cramer: c₁ = det[w v₂]/det[v₁ v₂])</p>
      </Formula>

      <H2>Rank, determinant and the rank-nullity theorem</H2>
      <P>
        The <b>rank</b> of A is the number of independent rows (= independent columns = non-zero rows of its echelon form).
        Geometrically, |det A| is the factor by which A scales areas (volumes); det A = 0 means some direction is crushed to 0.
      </P>
      <Formula>
        <p>Rank-nullity: rank A + nullity A = number of columns n</p>
        <p>det(AB) = det A·det B · det Aᵀ = det A · det(kA) = kⁿ det A · det A⁻¹ = 1/det A</p>
        <p>rank(AB) ≤ min(rank A, rank B) · rank(A) = rank(AᵀA)</p>
      </Formula>

      <H2>Eigenvalues and eigenvectors</H2>
      <Formula>
        <p>Av = λv, v ≠ 0 · λ solves det(A − λI) = 0</p>
        <p>Σλ = trace A · Πλ = det A · triangular A: λ = diagonal entries</p>
        <p>Aᵏ → λᵏ · A⁻¹ → 1/λ · A + kI → λ + k · Aᵀ → same λ · P⁻¹AP → same λ (vectors P⁻¹v)</p>
        <p>Real symmetric: real λ, orthogonal eigenvectors · orthogonal matrix: |λ| = 1</p>
        <p>Cayley-Hamilton: every matrix satisfies its own characteristic equation</p>
      </Formula>

      <H2>Systems of equations: Ax = b</H2>
      <Formula>
        <p>rank A ≠ rank [A | b] → no solution</p>
        <p>rank A = rank [A | b] = n → unique solution</p>
        <p>rank A = rank [A | b] = r &lt; n → infinitely many, with n − r free variables</p>
        <p>Ax = 0 always has x = 0; a non-trivial solution exists ⇔ det A = 0 (square A)</p>
      </Formula>

      <H2>Worked example: the λ-μ question</H2>
      <P>
        <b>Question.</b> For which λ and μ does x + y + z = 6, x + 2y + 3z = 10, x + 2y + λz = μ have (i) no solution, (ii) a
        unique solution, (iii) infinitely many?
      </P>
      <Formula>
        <p>R₂ − R₁ and R₃ − R₁: [1 1 1 | 6; 0 1 2 | 4; 0 1 λ − 1 | μ − 6]</p>
        <p>R₃ − R₂: [0 0 λ − 3 | μ − 10]</p>
        <p>λ ≠ 3: unique · λ = 3, μ ≠ 10: no solution · λ = 3, μ = 10: infinitely many</p>
      </Formula>

      <H2>Common GATE traps</H2>
      <Traps
        items={[
          "Eigenvalues of A² are λ², but the eigenvalues of A + B are not λ_A + λ_B in general.",
          "A repeated eigenvalue may have only one eigenvector (the matrix is then not diagonalisable).",
          "Rank of a product can drop: rank(AB) ≤ min(rank A, rank B).",
          "det(kA) = kⁿ det A for an n × n matrix - not k·det A.",
          "Sum of eigenvalues of A² is trace(A²), which you can get without finding the eigenvalues.",
        ]}
      />
    </Article>
  );
}

export function CalculusTheory() {
  return (
    <Article>
      <H2>Mean value theorems</H2>
      <Formula>
        <p>Rolle: f continuous on [a, b], differentiable on (a, b), f(a) = f(b) ⇒ f′(c) = 0 for some c in (a, b)</p>
        <p>Lagrange: f′(c) = [f(b) − f(a)]/(b − a) for some c in (a, b)</p>
        <p>Cauchy: [f(b) − f(a)]/[g(b) − g(a)] = f′(c)/g′(c)</p>
      </Formula>
      <P>
        Check both hypotheses: |x| on [−1, 1] fails differentiability, a function with a jump fails continuity - and then the
        conclusion may fail too.
      </P>

      <H2>Maxima and minima</H2>
      <Formula>
        <p>One variable: f′ = 0, then f″ &lt; 0 max, f″ &gt; 0 min. On a closed interval also compare the end-points.</p>
        <p>Two variables: fₓ = fᵧ = 0; r = fₓₓ, s = fₓᵧ, t = fᵧᵧ</p>
        <p>rt − s² &gt; 0 and r &lt; 0: max · rt − s² &gt; 0 and r &gt; 0: min · rt − s² &lt; 0: saddle · = 0: no decision</p>
        <p>Directional derivative of f along unit û: ∇f·û (largest = |∇f|, along ∇f)</p>
      </Formula>

      <H2>Integrals</H2>
      <Formula>
        <p>Fundamental theorem: d/dx ∫ₐˣ g(t) dt = g(x) · Leibniz rule for variable limits</p>
        <p>∫₁^∞ dx/xᵖ converges ⇔ p &gt; 1 · ∫₀¹ dx/xᵖ converges ⇔ p &lt; 1</p>
        <p>Double integral: change the order by sketching the region · polar: dA = r dr dθ</p>
        <p>Line integral of a gradient field: ∫ ∇φ·dr = φ(B) − φ(A), independent of the path</p>
      </Formula>

      <H2>Taylor series</H2>
      <Formula>
        <p>f(x) = Σ f⁽ᵏ⁾(a)(x − a)ᵏ/k!</p>
        <p>eˣ = Σ xᵏ/k! · sin x = x − x³/3! + … · cos x = 1 − x²/2! + … · ln(1 + x) = x − x²/2 + … (|x| &lt; 1)</p>
        <p>Use them for limits: (eˣ − 1)/x → 1, (1 − cos x)/x² → 1/2, (x − sin x)/x³ → 1/6</p>
      </Formula>

      <H2>Worked example</H2>
      <P>
        <b>Question.</b> Find the minimum of f(x) = 8 ln x − x² + 3 on [1, e].
      </P>
      <Formula>
        <p>f′ = 8/x − 2x = 0 → x = 2; f″(2) = −2 − 2 &lt; 0, so x = 2 is a maximum.</p>
        <p>The minimum must be at an end-point: f(1) = 2, f(e) = 11 − e² ≈ 3.61 → minimum at x = 1.</p>
      </Formula>

      <H2>Common GATE traps</H2>
      <Traps
        items={[
          "On a closed interval the extreme value may sit at an end-point, not at f′ = 0.",
          "rt − s² = 0 means the test fails - it does not mean 'saddle'.",
          "When changing the order of integration, the new limits come from the region, not from swapping the old ones.",
          "∫₀¹ dx/√x converges (= 2) even though the integrand blows up at 0.",
        ]}
      />
    </Article>
  );
}

export function DifferentialEquationsTheory() {
  return (
    <Article>
      <H2>First-order equations</H2>
      <Formula>
        <p>Separable: dy/dx = g(x)h(y) → ∫dy/h = ∫g dx</p>
        <p>Linear: y′ + P(x)y = Q(x) → IF = e^(∫P dx), y·IF = ∫Q·IF dx + C</p>
        <p>Exact: M dx + N dy = 0 with ∂M/∂y = ∂N/∂x · Bernoulli: y′ + Py = Qyⁿ (put v = y¹⁻ⁿ)</p>
      </Formula>

      <H2>Linear equations with constant coefficients</H2>
      <Formula>
        <p>Auxiliary equation for ay″ + by′ + cy = 0: ar² + br + c = 0</p>
        <p>Real r₁ ≠ r₂: c₁e^(r₁x) + c₂e^(r₂x) · repeated r: (c₁ + c₂x)e^(rx) · α ± iβ: e^(αx)(c₁cos βx + c₂sin βx)</p>
        <p>Total solution = CF + PI · PI by undetermined coefficients (multiply the trial by x if it repeats a CF term)</p>
        <p>Variation of parameters: y_p = −y₁∫(y₂g/W)dx + y₂∫(y₁g/W)dx, W = y₁y₂′ − y₁′y₂</p>
      </Formula>

      <H2>The Euler-Cauchy equation</H2>
      <Formula>
        <p>x²y″ + axy′ + by = 0: try y = xᵐ → m(m − 1) + am + b = 0</p>
        <p>Real m₁ ≠ m₂: c₁x^m₁ + c₂x^m₂ · repeated m: (c₁ + c₂ ln x)xᵐ · α ± iβ: x^α[c₁cos(β ln x) + c₂sin(β ln x)]</p>
        <p>Equivalently x = eᵗ turns it into a constant-coefficient equation in t</p>
      </Formula>

      <H2>Heat and wave equations</H2>
      <Formula>
        <p>uₜ = αuₓₓ, u(0, t) = u(L, t) = 0: u = Σ Bₙ sin(nπx/L) e^(−α(nπ/L)²t)</p>
        <p>uₜₜ = c²uₓₓ, string from rest: u = Σ Bₙ sin(nπx/L) cos(nπct/L); general solution f(x − ct) + g(x + ct)</p>
        <p>Bₙ = (2/L)∫₀ᴸ u(x, 0) sin(nπx/L) dx</p>
      </Formula>

      <H2>Worked example</H2>
      <P>
        <b>Question.</b> Solve x²y″ + xy′ − y = 0 with y(1) = 6, y′(1) = 2, and find y(2).
      </P>
      <Formula>
        <p>m(m − 1) + m − 1 = m² − 1 = 0 → m = ±1 → y = c₁x + c₂/x</p>
        <p>c₁ + c₂ = 6, c₁ − c₂ = 2 → c₁ = 4, c₂ = 2 → y(2) = 8 + 1 = 9</p>
      </Formula>

      <H2>Common GATE traps</H2>
      <Traps
        items={[
          "For Euler-Cauchy the indicial equation is m(m − 1) + am + b = 0 - not m² + am + b = 0.",
          "If the forcing term already appears in the CF, the PI trial needs an extra factor x (resonance).",
          "Order is the highest derivative; degree is its power after clearing radicals and fractions.",
          "In the heat equation, higher modes die faster (as n²) - so after a while only the first mode is left.",
        ]}
      />
    </Article>
  );
}

export function VectorCalculusTheory() {
  return (
    <Article>
      <H2>Gradient, divergence and curl</H2>
      <Formula>
        <p>∇φ = (φₓ, φᵧ, φ_z): normal to the level surfaces, points uphill</p>
        <p>∇·F = ∂P/∂x + ∂Q/∂y + ∂R/∂z: net outflow per unit volume</p>
        <p>∇×F = (Rᵧ − Q_z, P_z − Rₓ, Qₓ − Pᵧ): twice the local angular velocity</p>
        <p>Directional derivative of φ along û: ∇φ·û</p>
      </Formula>
      <P>
        <b>Solenoidal</b> means ∇·F = 0 everywhere; <b>irrotational</b> means ∇×F = 0, and then F = ∇φ is conservative (on a
        simply connected region): line integrals depend only on the end-points.
      </P>
      <Formula>
        <p>∇×(∇φ) = 0 · ∇·(∇×F) = 0 · ∇·(∇φ) = ∇²φ · ∇·r = 3 · ∇×r = 0 (r = position vector)</p>
      </Formula>

      <H2>The integral theorems</H2>
      <Formula>
        <p>Green: ∮_C (P dx + Q dy) = ∬_R (∂Q/∂x − ∂P/∂y) dA (C anticlockwise)</p>
        <p>Area = ½∮(x dy − y dx)</p>
        <p>Stokes: ∮_C F·dr = ∬_S (∇×F)·n̂ dS</p>
        <p>Gauss (divergence): ∯_S F·n̂ dS = ∭_V ∇·F dV</p>
      </Formula>

      <H2>Worked example</H2>
      <P>
        <b>Question.</b> Find ∮ (−y dx + x dy) round the cardioid r = 1 + cos θ.
      </P>
      <Formula>
        <p>Green: ∂Q/∂x − ∂P/∂y = 1 − (−1) = 2, so the integral is 2 × area</p>
        <p>Area = ½∫₀^2π (1 + cos θ)² dθ = 3π/2 → ∮ = 3π ≈ 9.42</p>
      </Formula>

      <H2>Common GATE traps</H2>
      <Traps
        items={[
          "Curl is a vector and divergence a scalar - an option of the wrong type can be ruled out at once.",
          "Flow along straight lines can still have curl (shear flow F = (y, 0) has curl −1).",
          "Green's theorem needs C anticlockwise; clockwise flips the sign.",
          "Gauss's theorem uses the outward normal of a closed surface - an open surface needs Stokes instead.",
        ]}
      />
    </Article>
  );
}

export function ComplexAnalysisTheory() {
  return (
    <Article>
      <H2>Analytic functions</H2>
      <Formula>
        <p>f = u + iv is analytic in a region if it has a derivative at every point of it</p>
        <p>Cauchy-Riemann: uₓ = vᵧ, uᵧ = −vₓ (with continuous partials) · f′ = uₓ + ivₓ</p>
        <p>u and v are then harmonic: ∇²u = ∇²v = 0 · harmonic conjugate: dv = −uᵧ dx + uₓ dy</p>
      </Formula>
      <P>
        z̄, |z|, Re z and Im z are nowhere analytic. |z|² satisfies Cauchy-Riemann only at z = 0, so it is differentiable there
        but analytic nowhere.
      </P>

      <H2>Cauchy's theorem and integral formula</H2>
      <Formula>
        <p>f analytic on and inside C: ∮_C f dz = 0</p>
        <p>a inside C: ∮_C f(z)/(z − a) dz = 2πi f(a) · ∮_C f(z)/(z − a)ⁿ⁺¹ dz = 2πi f⁽ⁿ⁾(a)/n!</p>
        <p>∮ (z − a)ⁿ dz round a = 2πi for n = −1, 0 for every other integer</p>
      </Formula>

      <H2>Series, Taylor and Laurent</H2>
      <Formula>
        <p>Geometric Σ rⁿ: |r| &lt; 1 · p-series Σ 1/nᵖ: p &gt; 1 · ratio test L = lim|aₙ₊₁/aₙ| &lt; 1</p>
        <p>Radius of a power series: R = 1/lim|cₙ₊₁/cₙ| = distance to the nearest singularity</p>
        <p>Laurent series about a: Σ cₙ(z − a)ⁿ over all integers n, in an annulus between singularities</p>
      </Formula>

      <H2>Residues</H2>
      <Formula>
        <p>Residue theorem: ∮_C f dz = 2πi × Σ (residues inside C)</p>
        <p>Simple pole: Res = lim (z − a)f(z) = p(a)/q′(a) for f = p/q</p>
        <p>Pole of order m: Res = 1/(m − 1)! · lim dᵐ⁻¹/dzᵐ⁻¹ [(z − a)ᵐ f(z)]</p>
        <p>Res = coefficient of 1/(z − a) in the Laurent series about a</p>
      </Formula>

      <H2>Worked example</H2>
      <P>
        <b>Question.</b> Evaluate ∮ sin(πz)/(z²(z − 2)) dz round |z| = 3.
      </P>
      <Formula>
        <p>sin πz ≈ πz near 0, so z = 0 is a simple pole: Res = lim sin πz/(z(z − 2)) = −π/2</p>
        <p>Res at z = 2: sin 2π/4 = 0 → ∮ = 2πi(−π/2) = −π²i</p>
      </Formula>

      <H2>Common GATE traps</H2>
      <Traps
        items={[
          "Check which poles are inside the contour: compare |pole − centre| with the radius.",
          "A zero of the numerator can lower a pole's order (sin z/z² has a simple pole at 0).",
          "Clockwise contours give −2πi Σ Res.",
          "Satisfying Cauchy-Riemann at one point is not the same as being analytic.",
        ]}
      />
    </Article>
  );
}

export function ProbabilityTheory() {
  return (
    <Article>
      <H2>Descriptive statistics</H2>
      <Formula>
        <p>Mean x̄ = Σx/n · median: middle value · mode: most frequent</p>
        <p>Variance σ² = Σ(x − x̄)²/n = (mean of x²) − x̄² · sample variance s² uses n − 1</p>
        <p>x → ax + b: mean → a·mean + b, σ → |a|σ · empirical: mean − mode ≈ 3(mean − median)</p>
      </Formula>

      <H2>Probability rules</H2>
      <Formula>
        <p>P(A ∪ B) = P(A) + P(B) − P(A ∩ B) · P(A | B) = P(A ∩ B)/P(B)</p>
        <p>Independent: P(A ∩ B) = P(A)P(B) · ⁿPᵣ = n!/(n − r)! · ⁿCᵣ = n!/(r!(n − r)!)</p>
        <p>Total probability: P(B) = Σ P(B | Aᵢ)P(Aᵢ) · Bayes: P(Aᵢ | B) = P(B | Aᵢ)P(Aᵢ)/P(B)</p>
      </Formula>

      <H2>Distributions</H2>
      <Formula>
        <p>Binomial B(n, p): ⁿCₖpᵏ(1 − p)ⁿ⁻ᵏ, mean np, variance np(1 − p)</p>
        <p>Poisson(λ): e^(−λ)λᵏ/k!, mean = variance = λ · approximates B(n, p) with λ = np</p>
        <p>Geometric (trials to 1st success): (1 − p)ᵏ⁻¹p, mean 1/p</p>
        <p>Uniform U(a, b): mean (a + b)/2, variance (b − a)²/12 · Exponential(λ): λe^(−λx), mean 1/λ, memoryless</p>
        <p>Normal N(μ, σ²): Z = (X − μ)/σ; 68.3%, 95.4%, 99.7% within 1σ, 2σ, 3σ</p>
      </Formula>

      <H2>Correlation and regression</H2>
      <Formula>
        <p>r = Cov(X, Y)/(σₓσᵧ), −1 ≤ r ≤ 1</p>
        <p>y on x: y − ȳ = b_yx(x − x̄), b_yx = r σᵧ/σₓ · x on y: x − x̄ = b_xy(y − ȳ), b_xy = r σₓ/σᵧ</p>
        <p>b_yx · b_xy = r² · both lines pass through (x̄, ȳ)</p>
      </Formula>

      <H2>Worked example</H2>
      <P>
        <b>Question.</b> 60% of parts come from machine A (2% defective) and 40% from B (3% defective). A part is defective.
        What is the probability it came from A?
      </P>
      <Formula>
        <p>P(D) = 0.6 × 0.02 + 0.4 × 0.03 = 0.012 + 0.012 = 0.024</p>
        <p>P(A | D) = 0.012/0.024 = 0.5</p>
      </Formula>

      <H2>Common GATE traps</H2>
      <Traps
        items={[
          "Mutually exclusive is not independent: exclusive events with non-zero probabilities are always dependent.",
          "For a continuous random variable P(X = x) = 0, so ≤ and < give the same probability.",
          "A pdf must integrate to 1 - use that to find an unknown constant.",
          "Poisson's mean and variance are equal; the binomial's variance is smaller than its mean.",
          "The two regression coefficients have the same sign as r, and r = ±√(b_yx·b_xy).",
        ]}
      />
    </Article>
  );
}
