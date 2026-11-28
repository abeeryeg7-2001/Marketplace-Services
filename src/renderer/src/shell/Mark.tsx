/** Marsad's mark: an observatory dome with its shutter open and a rising line inside. Drawn from tokens. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden focusable="false">
      <rect width="32" height="32" rx="8" fill="rgb(var(--c-primary))" />
      <path d="M7 22.5a9 9 0 0 1 18 0z" fill="none" stroke="rgb(var(--c-on-primary))" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M6 22.5h20" stroke="rgb(var(--c-on-primary))" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M16 13.5v-4.5" stroke="rgb(var(--c-on-primary))" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M11.5 20l2.8-2.6 2.2 1.4 4-3.8" fill="none" stroke="rgb(var(--c-accent-soft))" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
