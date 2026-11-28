import { STAR, STAR_INNER } from '@/ui/star'

/** Marsad's mark: a saffron star with the observatory's round opening cut into it. Drawn from tokens. */
export function Mark({ className, hole = 'rgb(var(--c-slab))' }: { className?: string; hole?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden focusable="false">
      <path d={STAR} fill="rgb(var(--c-highlight))" />
      <circle cx="50" cy="50" r="15" fill={hole} />
    </svg>
  )
}

/** Outlined double star used as tile decoration in corners. Purely decorative. */
export function TileStar({ className, filled = false, size = 250 }: { className?: string; filled?: boolean; size?: number }) {
  return (
    <svg aria-hidden focusable="false" width={size} height={size} viewBox="0 0 100 100" className={className ?? 'tile-star'}>
      {filled ? (
        <path d={STAR} fill="currentColor" />
      ) : (
        <>
          <path d={STAR} fill="none" stroke="currentColor" strokeWidth="2" />
          <path d={STAR_INNER} fill="none" stroke="currentColor" strokeWidth="2" />
        </>
      )}
    </svg>
  )
}
