/**
 * Google Analytics 4 events (client side).
 *
 * Every event the admin dashboard reports on is named here, so the names the
 * site sends and the names the dashboard queries can never drift apart. Event
 * names carry the meaning (`lead_demo`, not `lead` + a `form` parameter):
 * GA4 can report on event names and page paths straight away, whereas custom
 * parameters would first have to be registered in the GA4 admin.
 *
 * `track` is a no-op when GA isn't loaded (no measurement ID, ad blocker, or
 * the admin area), so callers never need to check.
 */

export const GA_EVENTS = {
  openEnquiry: "open_enquiry",
  openDemo: "open_demo",
  openSeminar: "open_seminar",
  openEnroll: "open_enroll",
  leadEnquiry: "lead_enquiry",
  leadDemo: "lead_demo",
  leadSeminar: "lead_seminar",
  leadLab: "lead_lab",
  enrollSubmit: "enroll_submit",
  clickWhatsApp: "click_whatsapp",
  clickCall: "click_call",
  labTourDone: "lab_tour_done",
  labPyqAttempt: "lab_pyq_attempt",
} as const;

export type GaEvent = (typeof GA_EVENTS)[keyof typeof GA_EVENTS];

type Gtag = (command: "event", name: string, params?: Record<string, unknown>) => void;

export function track(name: GaEvent, params?: Record<string, string | number | boolean | undefined>) {
  if (typeof window === "undefined") return;
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  if (typeof gtag !== "function") return;
  try {
    gtag("event", name, params);
  } catch {
    // Analytics must never break the page.
  }
}
