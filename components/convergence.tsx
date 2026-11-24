"use client"

import { useDeferredValue, useMemo } from "react"
import {
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts"
import { riemannSum, type Method } from "@/lib/riemann"

type Props = {
  f: (x: number) => number
  a: number
  b: number
  method: Method
  n: number
  reference: number
}

export default function Convergence({ f, a, b, method, n, reference }: Props) {
  const deferredN = useDeferredValue(n)

  const data = useMemo(() => {
    const steps = new Set<number>()
    if (deferredN <= 60) {
      for (let k = 1; k <= deferredN; k++) steps.add(k)
    } else {
      for (let i = 0; i < 60; i++) steps.add(Math.max(1, Math.round(1 + (i * (deferredN - 1)) / 59)))
      steps.add(deferredN)
    }
    return [...steps].sort((p, q) => p - q).map((k) => {
      const s = riemannSum(f, a, b, k, method)
      return { n: k, sum: Number.isFinite(s) ? s : null }
    })
  }, [f, a, b, method, deferredN])

  return (
    <div className="rounded-2xl border border-line bg-surface/90 p-4 backdrop-blur">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-[11px] font-medium uppercase tracking-widest text-dim">Sum vs. n</span>
        <span className="font-mono text-[10px] text-dim opacity-70">dashed = reference</span>
      </div>
      <div className="h-[110px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 4 }}>
            <XAxis dataKey="n" hide />
            <YAxis hide domain={["auto", "auto"]} />
            {Number.isFinite(reference) && (
              <ReferenceLine y={reference} stroke="#2b3648" strokeDasharray="3 3" />
            )}
            <Line
              type="monotone"
              dataKey="sum"
              stroke="#7dd3fc"
              strokeWidth={1.5}
              dot={false}
              connectNulls
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
