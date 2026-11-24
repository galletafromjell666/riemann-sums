import { compile } from "mathjs"

export type Method = "left" | "right" | "midpoint" | "trapezoid"

export const METHODS: { value: Method; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
  { value: "midpoint", label: "Mid" },
  { value: "trapezoid", label: "Trap" },
]

/** Compile a mathjs expression into x -> y. Non-numbers (complex, units) and
 *  non-finite values become NaN so callers can treat them as holes. */
export function compileFn(expr: string): (x: number) => number {
  const node = compile(expr)
  const scope = { x: 0 }
  return (x: number) => {
    scope.x = x
    try {
      const v = node.evaluate(scope)
      return typeof v === "number" && Number.isFinite(v) ? v : Number.NaN
    } catch {
      return Number.NaN
    }
  }
}

export type Rect = { x0: number; x1: number; h0: number; h1: number }

export function rects(
  f: (x: number) => number,
  a: number,
  b: number,
  n: number,
  method: Method,
): Rect[] {
  const dx = (b - a) / n
  const out: Rect[] = []
  for (let i = 0; i < n; i++) {
    const x0 = a + i * dx
    const x1 = x0 + dx
    let h0: number
    let h1: number
    if (method === "left") h0 = h1 = f(x0)
    else if (method === "right") h0 = h1 = f(x1)
    else if (method === "midpoint") h0 = h1 = f(x0 + dx / 2)
    else {
      h0 = f(x0)
      h1 = f(x1)
    }
    out.push({ x0, x1, h0, h1 })
  }
  return out
}

/** Signed area of the rectangles. NaN if any sample is undefined. */
export function riemannSum(
  f: (x: number) => number,
  a: number,
  b: number,
  n: number,
  method: Method,
): number {
  let sum = 0
  for (const r of rects(f, a, b, n, method)) {
    if (!Number.isFinite(r.h0) || !Number.isFinite(r.h1)) return Number.NaN
    sum += ((r.h0 + r.h1) / 2) * (r.x1 - r.x0)
  }
  return sum
}

/** Composite Simpson's rule. "Reference" number, not a symbolic antiderivative. */
export function referenceIntegral(
  f: (x: number) => number,
  a: number,
  b: number,
  n = 2000,
): number {
  if (n % 2 === 1) n++
  const h = (b - a) / n
  let sum = f(a)
  if (!Number.isFinite(sum)) return Number.NaN
  for (let i = 1; i < n; i++) {
    const v = f(a + i * h)
    if (!Number.isFinite(v)) return Number.NaN
    sum += v * (i % 2 === 1 ? 4 : 2)
  }
  const last = f(b)
  if (!Number.isFinite(last)) return Number.NaN
  return ((sum + last) * h) / 3
}

/** Visible y window: 5th–95th percentile of samples (so one asymptote can't
 *  squash the graph), always including the x-axis. */
export function yRange(f: (x: number) => number, a: number, b: number): [number, number] {
  const N = 240
  const vals: number[] = []
  for (let i = 0; i <= N; i++) {
    const v = f(a + ((b - a) * i) / N)
    if (Number.isFinite(v)) vals.push(v)
  }
  if (vals.length === 0) return [-1, 1]
  vals.sort((p, q) => p - q)
  const at = (t: number) => vals[Math.floor(t * (vals.length - 1))]
  let lo = Math.min(at(0.05), 0)
  let hi = Math.max(at(0.95), 0)
  if (hi - lo < 1e-6) {
    lo -= 1
    hi += 1
  }
  const pad = (hi - lo) * 0.12
  return [lo - pad, hi + pad]
}
