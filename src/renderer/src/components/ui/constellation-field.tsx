/**
 * Constellation Field: drifting stars joined by fading lines, drawn toward the pointer.
 * Ported from the canvas loop in 21st.dev's mengto/constellation-field (MengTo/threeui, MIT) into a plain
 * React canvas: no iframe, no CDN scripts. Colour comes from the theme, it fills its parent, it stops
 * drawing when the window is hidden, and it holds one still frame when reduced motion is requested.
 */
import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

interface Node { x: number; y: number; vx: number; vy: number; r: number }

export function ConstellationField({
  className,
  density = 1,
  link = 150,
  colorVar = '--hex-gold',
  opacity = 1
}: {
  className?: string
  /** 1 = about one star per 16,000 px² */
  density?: number
  /** longest line between two stars, in px */
  link?: number
  /** a --hex-* token to draw with */
  colorVar?: string
  opacity?: number
}) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let width = 0
    let height = 0
    let nodes: Node[] = []
    let color = '#e6c879'
    let frame = 0
    const pointer = { x: -9999, y: -9999 }

    const readColor = () => {
      color = getComputedStyle(document.documentElement).getPropertyValue(colorVar).trim() || color
    }
    const seed = () => {
      const count = Math.max(12, Math.min(110, Math.round(((width * height) / 16000) * density)))
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.6 + 0.8
      }))
    }
    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      seed()
      if (still) draw(false)
    }

    const draw = (move: boolean) => {
      ctx.clearRect(0, 0, width, height)
      ctx.strokeStyle = color
      ctx.fillStyle = color
      ctx.lineWidth = 0.8
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y)
          if (d < link) {
            ctx.globalAlpha = opacity * (0.06 + (1 - d / link) * 0.32)
            ctx.beginPath()
            ctx.moveTo(nodes[i].x, nodes[i].y)
            ctx.lineTo(nodes[j].x, nodes[j].y)
            ctx.stroke()
          }
        }
      }
      const t = performance.now() * 0.001
      for (const n of nodes) {
        if (move) {
          n.x += n.vx
          n.y += n.vy
          if (n.x < 0 || n.x > width) n.vx *= -1
          if (n.y < 0 || n.y > height) n.vy *= -1
          const pd = Math.hypot(n.x - pointer.x, n.y - pointer.y)
          if (pd < 200) {
            n.x -= (n.x - pointer.x) * 0.004
            n.y -= (n.y - pointer.y) * 0.004
          }
        }
        const pulse = 0.7 + Math.sin(t + n.x * 0.01) * 0.3
        ctx.globalAlpha = opacity * pulse * 0.22
        ctx.beginPath()
        ctx.arc(n.x, n.y, n.r * 2.6, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = opacity * pulse * 0.9
        ctx.beginPath()
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }
    const loop = () => {
      draw(true)
      frame = requestAnimationFrame(loop)
    }

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = e.clientX - rect.left
      pointer.y = e.clientY - rect.top
    }
    const onLeave = () => {
      pointer.x = -9999
      pointer.y = -9999
    }

    readColor()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    const mo = new MutationObserver(() => {
      readColor()
      if (still) draw(false)
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onScheme = () => readColor()
    mq.addEventListener('change', onScheme)
    window.addEventListener('pointermove', onPointer, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    resize()
    if (!still) frame = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      mo.disconnect()
      mq.removeEventListener('change', onScheme)
      window.removeEventListener('pointermove', onPointer)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [density, link, colorVar, opacity])

  return <canvas ref={ref} aria-hidden className={cn('pointer-events-none block h-full w-full', className)} />
}

export default ConstellationField
