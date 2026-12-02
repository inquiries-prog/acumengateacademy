/**
 * Fee and GST arithmetic, safe to import from client components.
 *
 * Kept apart from lib/payments.ts on purpose: that module uses node:crypto,
 * and webpack builds (used on hosts that can't run Turbopack's worker
 * processes) refuse to bundle node: imports into browser code.
 */

// --- GST (SRS 11.2, 11.3) -------------------------------------------------

export interface FeeBreakdown {
  fee: number;
  gstRate: number;
  gst: number;
  total: number;
}

/**
 * The batch fee is GST-INCLUSIVE: it is exactly what the student pays (client
 * decision, Nov 2026 - ₹15,000 online / ₹45,000 offline). GST is still shown
 * as a separate line (SRS 11.2) by splitting it back out of the total:
 *   base = total × 100 / (100 + rate), GST = total − base.
 * GST is taken as the remainder so base + GST always equals the total to the
 * paisa, which matters on a tax invoice.
 */
export function calculateFees(feeInRupees: number, gstRatePercent?: number): FeeBreakdown {
  const rate = gstRatePercent ?? Number(process.env.GST_RATE_PERCENT ?? 18);
  const total = round2(feeInRupees);
  const fee = round2((total * 100) / (100 + rate));
  return { fee, gstRate: rate, gst: round2(total - fee), total };
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function formatRupees(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}
