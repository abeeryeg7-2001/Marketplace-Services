/** App mark: an open box with a rising line. Drawn from tokens so it follows the theme. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden focusable="false">
      <rect x="0" y="0" width="32" height="32" rx="8" fill="rgb(var(--c-primary))" />
      <path d="M8 13.5 16 9.5l8 4v9L16 26.5l-8-4z" fill="none" stroke="rgb(var(--c-on-primary))" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8 13.5 16 17.5l8-4M16 17.5v9" fill="none" stroke="rgb(var(--c-on-primary))" strokeWidth="1.8" strokeLinejoin="round" opacity=".55" />
      <path d="M11 20.5l3-2.5 2.5 1.5 4.5-4" fill="none" stroke="rgb(var(--c-accent-soft))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
