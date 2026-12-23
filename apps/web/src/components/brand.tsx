/** The mark: an H drawn as a suspension bridge. Same drawing as src/app/icon.svg. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden className={className}>
      <path strokeWidth="3.6" d="M10.5 7v18.5M21.5 7v18.5" />
      <path strokeWidth="3" d="M4 19.5h24" />
      <path strokeWidth="1.8" d="M10.5 7Q9 15 4 19.5M10.5 7Q16 23 21.5 7M21.5 7Q23 15 28 19.5" />
    </svg>
  );
}

export function Brand() {
  return (
    <span className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
      <LogoMark className="size-9 rounded-lg bg-sidebar-primary text-sidebar-primary-foreground" />
      <span className="lg:group-data-collapsed/sidebar:sr-only">
        Construct<span className="text-sidebar-primary">Hub</span>
      </span>
    </span>
  );
}
