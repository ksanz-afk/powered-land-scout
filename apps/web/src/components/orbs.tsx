/** The brand's soft blue (energy) and green (community) orbs, behind page content. */
export function Orbs() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[560px] overflow-hidden print:hidden">
      <div className="absolute -right-24 -top-32 size-[560px] rounded-full bg-[radial-gradient(circle,rgba(232,163,61,0.34),transparent_65%)]" />
      <div className="absolute -left-32 top-20 size-[500px] rounded-full bg-[radial-gradient(circle,rgba(31,111,100,0.26),transparent_65%)]" />
    </div>
  );
}
