import { useId } from 'react'

/** The ring, open at the top end like a dome's shutter, on a 100 x 100 grid. */
export const MARK_RING = 'M73.6 21.6 A38 38 0 1 0 84.4 33.8'
/** A four-point star at the centre: the one the observatory is pointed at. */
export const MARK_STAR = 'M50 26 C52.2 41.5 55.5 45.8 72 50 C55.5 54.2 52.2 58.5 50 74 C47.8 58.5 44.5 54.2 28 50 C44.5 45.8 47.8 41.5 50 26 Z'

/**
 * Marsad's mark for Thuraya: an observatory aperture (an open gold ring) holding one bright star, with a small
 * companion star in the gap. Gold is lit from the top. Decorative; the wordmark next to it names the app.
 */
export function Mark({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden focusable="false">
      <defs>
        <linearGradient id={`mk-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff1c2" />
          <stop offset="55%" stopColor="#e6c879" />
          <stop offset="100%" stopColor="#b08a2e" />
        </linearGradient>
        <radialGradient id={`mg-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e6c879" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#e6c879" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="30" fill={`url(#mg-${id})`} />
      <path d={MARK_RING} fill="none" stroke={`url(#mk-${id})`} strokeWidth="7" strokeLinecap="round" />
      <path d={MARK_STAR} fill={`url(#mk-${id})`} />
      <circle cx="83" cy="20" r="4.5" fill="#fff1c2" />
    </svg>
  )
}
