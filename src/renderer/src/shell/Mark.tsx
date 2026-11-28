/** Marsad's mark: an observatory with its shutter open and a telescope on a star. Drawn from tokens. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden focusable="false">
      <rect width="32" height="32" rx="8" fill="rgb(var(--c-primary))" />
      <MarkShapes fg="rgb(var(--c-on-primary))" bg="rgb(var(--c-primary))" star="rgb(var(--c-accent-soft))" />
    </svg>
  )
}

export function MarkShapes({ fg, bg, star }: { fg: string; bg: string; star: string }) {
  return (
    <g>
      <rect x="8.5" y="21" width="15" height="5" rx="1" fill={fg} />
      <path d="M8.5 21a7.5 7.5 0 0 1 15 0z" fill={fg} />
      <path d="M16 21 19.6 14.6" stroke={bg} strokeWidth="1.9" strokeLinecap="round" />
      <path d="M18.4 16.2 23.4 10.6" stroke={fg} strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="25.6" cy="7.6" r="1.6" fill={star} />
    </g>
  )
}
