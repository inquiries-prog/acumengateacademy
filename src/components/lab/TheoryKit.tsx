/** Building blocks for the written theory under each lab (server-rendered, dark zone). */
export function Article({ children }: { children: React.ReactNode }) {
  return <article className="max-w-3xl text-[15px] leading-relaxed text-white/70 sm:text-base [&_b]:text-white">{children}</article>;
}
export function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-14 font-display text-display-sm first:mt-0">{children}</h2>;
}
export function P({ children }: { children: React.ReactNode }) {
  return <p className="mt-4">{children}</p>;
}
export function Formula({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-4 overflow-x-auto rounded-2xl bg-[var(--lab-surface)] px-5 py-4 font-mono text-[14px] leading-relaxed text-white/90 ring-1 ring-white/10 [&_b]:text-white">
      {children}
    </div>
  );
}
export function Traps({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="mt-4 list-disc space-y-2 pl-5">
      {items.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  );
}
