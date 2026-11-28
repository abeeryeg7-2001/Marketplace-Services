/**
 * Number Ticker: a figure that counts up to its value (and glides between values on refresh).
 * Built for Thuraya in the style of 21st.dev's number tickers. The final value is always in the DOM for
 * screen readers and tests; only the moving copy is hidden from them. No motion when reduced motion is on.
 */
import { useEffect, useRef, useState } from 'react'
import { animate } from 'motion/react'

export function NumberTicker({ value, format, duration = 1.1 }: { value: number; format: (n: number) => string; duration?: number }) {
  const [shown, setShown] = useState(value)
  const from = useRef(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(value)
      from.current = value
      return
    }
    const controls = animate(from.current, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setShown(v),
      onComplete: () => setShown(value)
    })
    from.current = value
    return () => controls.stop()
  }, [value, duration])
  return (
    <>
      <span aria-hidden>{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  )
}
