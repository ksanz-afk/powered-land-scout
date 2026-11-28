"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-full bg-foreground px-4 py-1.5 text-sm font-medium text-background transition hover:opacity-85 print:hidden"
    >
      Save as PDF
    </button>
  );
}
