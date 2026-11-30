import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-white/70 backdrop-blur-xl">
      <div className="mx-auto flex h-12 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
          <span className="flex items-center gap-[3px]" aria-hidden>
            <span className="size-3 rounded-full bg-[var(--viz-energy)]" />
            <span className="size-2 rounded-full bg-[var(--viz-community)]" />
          </span>
          Powered Land Scout
        </Link>
        <nav className="flex items-center gap-4 text-[13px] text-muted-foreground sm:gap-6">
          <Link href="/texas" className="transition-colors hover:text-foreground">
            Find land
          </Link>
          <Link href="/derisk/48441" className="transition-colors hover:text-foreground">
            Derisk
          </Link>
          <Link href="/compare" className="transition-colors hover:text-foreground">
            Compare
          </Link>
          <Link href="/learn" className="transition-colors hover:text-foreground">
            Learn
          </Link>
          <span className="hidden rounded-full bg-black/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-flex">
            Demo data
          </span>
        </nav>
      </div>
    </header>
  );
}
