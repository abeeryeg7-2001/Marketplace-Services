/**
 * Glowing Effect: a border light that follows the pointer around a card.
 * From 21st.dev (manuarora700/glowing-effect, Aceternity UI); colours changed to Thuraya gold and ice,
 * and it switches itself off when the system asks for reduced motion.
 */
import { memo, useCallback, useEffect, useRef, type CSSProperties } from 'react'
import { animate } from 'motion/react'
import { cn } from '@/lib/utils'

interface GlowingEffectProps {
  blur?: number
  inactiveZone?: number
  proximity?: number
  spread?: number
  glow?: boolean
  className?: string
  disabled?: boolean
  movementDuration?: number
  borderWidth?: number
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// gold, champagne, ice and bronze: the four lights of the theme, repeated around the rim
const GOLD_GRADIENT = `radial-gradient(circle, #e6c879 10%, #e6c87900 20%),
  radial-gradient(circle at 40% 40%, #fff1c2 5%, #fff1c200 15%),
  radial-gradient(circle at 60% 60%, #7fc4ff 10%, #7fc4ff00 20%),
  radial-gradient(circle at 40% 60%, #bd9434 10%, #bd943400 20%),
  repeating-conic-gradient(from 236.84deg at 50% 50%,
    #e6c879 0%,
    #fff1c2 calc(25% / var(--repeating-conic-gradient-times)),
    #7fc4ff calc(50% / var(--repeating-conic-gradient-times)),
    #bd9434 calc(75% / var(--repeating-conic-gradient-times)),
    #e6c879 calc(100% / var(--repeating-conic-gradient-times)))`

const GlowingEffect = memo(function GlowingEffect({
  blur = 0,
  inactiveZone = 0.7,
  proximity = 0,
  spread = 20,
  glow = false,
  className,
  movementDuration = 2,
  borderWidth = 1,
  disabled = false
}: GlowingEffectProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const lastPosition = useRef({ x: 0, y: 0 })
  const animationFrameRef = useRef<number>(0)
  const off = disabled || reducedMotion()

  const handleMove = useCallback(
    (e?: { x: number; y: number }) => {
      if (!containerRef.current) return
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = requestAnimationFrame(() => {
        const element = containerRef.current
        if (!element) return
        const { left, top, width, height } = element.getBoundingClientRect()
        const mouseX = e?.x ?? lastPosition.current.x
        const mouseY = e?.y ?? lastPosition.current.y
        if (e) lastPosition.current = { x: mouseX, y: mouseY }
        const center = [left + width * 0.5, top + height * 0.5]
        const distanceFromCenter = Math.hypot(mouseX - center[0], mouseY - center[1])
        const inactiveRadius = 0.5 * Math.min(width, height) * inactiveZone
        if (distanceFromCenter < inactiveRadius) {
          element.style.setProperty('--active', '0')
          return
        }
        const isActive = mouseX > left - proximity && mouseX < left + width + proximity && mouseY > top - proximity && mouseY < top + height + proximity
        element.style.setProperty('--active', isActive ? '1' : '0')
        if (!isActive) return
        const currentAngle = parseFloat(element.style.getPropertyValue('--start')) || 0
        const targetAngle = (180 * Math.atan2(mouseY - center[1], mouseX - center[0])) / Math.PI + 90
        const angleDiff = ((targetAngle - currentAngle + 180) % 360) - 180
        animate(currentAngle, currentAngle + angleDiff, {
          duration: movementDuration,
          ease: [0.16, 1, 0.3, 1],
          onUpdate: (value) => element.style.setProperty('--start', String(value))
        })
      })
    },
    [inactiveZone, proximity, movementDuration]
  )

  useEffect(() => {
    if (off) return
    const handleScroll = () => handleMove()
    const handlePointerMove = (e: PointerEvent) => handleMove(e)
    // the app scrolls inside <main>, not the window: listen in the capture phase to catch every scroller
    window.addEventListener('scroll', handleScroll, { passive: true, capture: true })
    document.body.addEventListener('pointermove', handlePointerMove, { passive: true })
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
      window.removeEventListener('scroll', handleScroll, { capture: true })
      document.body.removeEventListener('pointermove', handlePointerMove)
    }
  }, [handleMove, off])

  if (off) return null
  return (
    <>
      <div className={cn('pointer-events-none absolute -inset-px hidden rounded-[inherit] border opacity-0 transition-opacity', glow && 'opacity-100')} aria-hidden />
      <div
        ref={containerRef}
        aria-hidden
        style={
          {
            '--blur': `${blur}px`,
            '--spread': spread,
            '--start': '0',
            '--active': '0',
            '--glowingeffect-border-width': `${borderWidth}px`,
            '--repeating-conic-gradient-times': '5',
            '--gradient': GOLD_GRADIENT
          } as CSSProperties
        }
        className={cn('pointer-events-none absolute inset-0 rounded-[inherit] opacity-100 transition-opacity', glow && 'opacity-100', blur > 0 && 'blur-[var(--blur)]', className)}
      >
        <div
          className={cn(
            'glow',
            'rounded-[inherit]',
            'after:absolute after:inset-[calc(-1*var(--glowingeffect-border-width))] after:rounded-[inherit] after:content-[""]',
            'after:[border:var(--glowingeffect-border-width)_solid_transparent]',
            'after:[background:var(--gradient)] after:[background-attachment:fixed]',
            'after:opacity-[var(--active)] after:transition-opacity after:duration-300',
            'after:[mask-clip:padding-box,border-box]',
            'after:[mask-composite:intersect]',
            'after:[mask-image:linear-gradient(#0000,#0000),conic-gradient(from_calc((var(--start)-var(--spread))*1deg),#00000000_0deg,#fff,#00000000_calc(var(--spread)*2deg))]'
          )}
        />
      </div>
    </>
  )
})

export { GlowingEffect }
export default GlowingEffect
