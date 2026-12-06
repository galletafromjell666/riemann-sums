"use client"

import { Coordinates, Line, Mafs, MovablePoint, Plot, Text } from "mafs"
import { useEffect, useMemo, useRef, useState } from "react"
import { rectTransition } from "@/lib/machines"
import { rects, yRange, type Method, type Rect } from "@/lib/riemann"

const CURVE = "#7dd3fc"
const LIMIT = "#fbbf24"
const EPS = 1e-9

/** Sneaky: SVG path `d` can't be CSS-transitioned, so we lerp the heights in JS.
 *  Which transition applies is decided by `rectTransition` (lib/machines.ts). */
function useTweened(target: number[]) {
  const [shown, setShown] = useState(target)
  const shownRef = useRef(target)
  const raf = useRef(0)
  shownRef.current = shown

  useEffect(() => {
    cancelAnimationFrame(raf.current)
    const plan = rectTransition(shownRef.current, target)
    if (plan.kind === "snap") {
      setShown(plan.to)
      return
    }
    const from = plan.from
    const start = performance.now()
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / 180)
      const eased = 1 - Math.pow(1 - k, 3)
      setShown(from.map((v, i) => v + (plan.to[i] - v) * eased))
      if (k < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [target])

  return shown
}

const round = (v: number) => Math.round(v * 1e4) / 1e4

function rectsPath(geometry: Rect[], heights: number[]) {
  let d = ""
  for (let i = 0; i < geometry.length; i++) {
    const h0 = heights[2 * i]
    const h1 = heights[2 * i + 1]
    if (!Number.isFinite(h0) || !Number.isFinite(h1)) continue
    const { x0, x1 } = geometry[i]
    d += `M${round(x0)},0L${round(x0)},${round(h0)}L${round(x1)},${round(h1)}L${round(x1)},0Z`
  }
  return d
}

type Props = {
  f: (x: number) => number
  a: number
  b: number
  n: number
  method: Method
  onBoundsChange: (a: number, b: number) => void
}

export default function RiemannPlot({ f, a, b, n, method, onBoundsChange }: Props) {
  const lo = Math.min(a, b)
  const hi = Math.max(a, b)

  const geometry = useMemo(() => rects(f, lo, hi, n, method), [f, lo, hi, n, method])
  const target = useMemo(() => geometry.flatMap((r) => [r.h0, r.h1]), [geometry])
  const heights = useTweened(target)
  const d = useMemo(() => rectsPath(geometry, heights), [geometry, heights])

  const viewBox = useMemo(
    () => ({
      x: [lo, hi] as [number, number],
      y: yRange(f, lo, hi),
      padding: Math.max((hi - lo) * 0.06, 0.01),
    }),
    [f, lo, hi],
  )

  const dragA = (p: [number, number]) => onBoundsChange(Math.min(p[0], hi - EPS), hi)
  const dragB = (p: [number, number]) => onBoundsChange(lo, Math.max(p[0], lo + EPS))

  return (
    <Mafs viewBox={viewBox} height={600} zoom={{ min: 0.5, max: 8 }} preserveAspectRatio={false}>
      <Coordinates.Cartesian subdivisions={2} />

      {/* Rectangles: one path, so 500 of them cost one DOM node. */}
      <path
        key={`${n}-${method}`}
        d={d}
        style={{
          transform: "var(--mafs-view-transform)",
          vectorEffect: "non-scaling-stroke",
          animation: "rect-fade 160ms ease-out",
          fill: "rgba(125,211,252,0.16)",
          stroke: "rgba(125,211,252,0.42)",
          strokeWidth: 1,
        }}
      />

      <Plot.OfX
        y={f}
        color={CURVE}
        weight={2.5}
        svgPathProps={{ style: { filter: "drop-shadow(0 0 8px rgba(125,211,252,0.55))" } }}
      />

      {/* Limits: guides + handles in their own color so they never read as the function. */}
      <Line.Segment
        point1={[lo, viewBox.y[0]]}
        point2={[lo, viewBox.y[1]]}
        color={LIMIT}
        style="dashed"
        weight={1}
        opacity={0.4}
      />
      <Line.Segment
        point1={[hi, viewBox.y[0]]}
        point2={[hi, viewBox.y[1]]}
        color={LIMIT}
        style="dashed"
        weight={1}
        opacity={0.4}
      />

      <MovablePoint point={[lo, 0]} onMove={dragA} constrain={(p) => [p[0], 0]} color={LIMIT} />
      <MovablePoint point={[hi, 0]} onMove={dragB} constrain={(p) => [p[0], 0]} color={LIMIT} />
      <Text x={lo} y={0} attach="s" attachDistance={20} size={12} color={LIMIT}>
        a
      </Text>
      <Text x={hi} y={0} attach="s" attachDistance={20} size={12} color={LIMIT}>
        b
      </Text>
    </Mafs>
  )
}
