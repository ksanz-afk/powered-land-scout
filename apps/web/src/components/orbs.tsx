/** The brand's soft blue (energy) and green (community) orbs, behind page content. */
export function Orbs() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[560px] overflow-hidden print:hidden">
      <div className="absolute -right-32 -top-40 size-[520px] rounded-full bg-[radial-gradient(circle,rgba(232,163,61,0.16),transparent_65%)]" />
      <div className="absolute -left-40 top-24 size-[460px] rounded-full bg-[radial-gradient(circle,rgba(31,111,100,0.13),transparent_65%)]" />
    </div>
  );
}
