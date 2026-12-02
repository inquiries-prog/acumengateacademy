/**
 * The Concept Lab is its own dark "zone" (client request, Dec 2026): from
 * the hub to every simulator the page turns near-black with a faint grid and
 * slow red glows, so stepping into /lab feels like walking into a lab. The
 * site header and footer stay as they are. Styles: .lab-zone in globals.css.
 */
export default function LabLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="lab-zone relative isolate overflow-hidden">
      <div aria-hidden="true" className="lab-zone-grid pointer-events-none absolute inset-0 -z-10" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-20 -z-10 h-[34rem] w-[34rem] rounded-full bg-red/[0.13] blur-3xl animate-glow-b" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-48 top-[60vh] -z-10 h-[40rem] w-[40rem] rounded-full bg-amber-400/[0.05] blur-3xl" />
      {children}
    </div>
  );
}
