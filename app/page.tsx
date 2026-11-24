"use client"

import { useEffect, useMemo, useState } from "react"
import Controls from "@/components/controls"
import Convergence from "@/components/convergence"
import RiemannPlot from "@/components/riemann-plot"
import { compileFn, referenceIntegral, riemannSum, type Method } from "@/lib/riemann"

const METHODS = new Set<Method>(["left", "right", "midpoint", "trapezoid"])

export default function Home() {
  const [expr, setExpr] = useState("x^2")
  const [f, setF] = useState(() => compileFn("x^2"))
  const [error, setError] = useState("")
  const [a, setA] = useState(0)
  const [b, setB] = useState(2)
  const [n, setN] = useState(10)
  const [method, setMethod] = useState<Method>("left")
  const [ready, setReady] = useState(false)

  // Restore a shared view after mount (no hydration mismatch).
  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    const num = (key: string) => {
      const v = Number(p.get(key))
      return p.has(key) && Number.isFinite(v) ? v : null
    }
    const q = p.get("f")
    if (q) setExpr(q)
    const pa = num("a")
    const pb = num("b")
    const pn = num("n")
    const pm = p.get("m")
    if (pa !== null) setA(pa)
    if (pb !== null) setB(pb)
    if (pn !== null) setN(Math.min(500, Math.max(1, Math.round(pn))))
    if (pm && METHODS.has(pm as Method)) setMethod(pm as Method)
    setReady(true)
  }, [])

  // Compile lazily; keep the last good function so the graph never disappears mid-type.
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        setF(() => compileFn(expr))
        setError("")
      } catch (e) {
        setError(e instanceof Error ? e.message : "Invalid expression")
      }
    }, 250)
    return () => clearTimeout(t)
  }, [expr])

  useEffect(() => {
    if (!ready) return
    const t = setTimeout(() => {
      const p = new URLSearchParams({ f: expr, a: String(a), b: String(b), n: String(n), m: method })
      history.replaceState(null, "", `?${p}`)
    }, 400)
    return () => clearTimeout(t)
  }, [ready, expr, a, b, n, method])

  const lo = Math.min(a, b)
  const hi = Math.max(a, b)
  const sum = useMemo(() => riemannSum(f, lo, hi, n, method), [f, lo, hi, n, method])
  const reference = useMemo(() => referenceIntegral(f, lo, hi), [f, lo, hi])

  return (
    <main className="min-h-dvh bg-[radial-gradient(1100px_520px_at_18%_-12%,#0e1a28_0%,var(--canvas)_58%)] text-ink">
      <div className="mx-auto grid max-w-[1500px] gap-4 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:px-6">
        <section className="relative overflow-hidden rounded-2xl border border-line">
          <RiemannPlot
            f={f}
            a={a}
            b={b}
            n={n}
            method={method}
            onBoundsChange={(na, nb) => {
              setA(na)
              setB(nb)
            }}
          />
          <div className="pointer-events-none absolute left-4 top-4 space-y-1 rounded-xl border border-line bg-canvas/85 px-3 py-2 backdrop-blur-sm">
            <h1 className="text-sm font-semibold tracking-tight text-ink">Riemann sums</h1>
            <p className="font-mono text-[11px] text-dim">
              ∫<sub className="text-limit">{lo}</sub>
              <sup className="text-limit">{hi}</sup> f(x) dx — drag{" "}
              <span className="text-limit">a</span> / <span className="text-limit">b</span>, scroll to zoom
            </p>
          </div>
        </section>

        <aside className="space-y-4">
          <Controls
            expr={expr}
            error={error}
            onExpr={setExpr}
            a={a}
            b={b}
            onA={setA}
            onB={setB}
            n={n}
            onN={setN}
            method={method}
            onMethod={setMethod}
            sum={sum}
            reference={reference}
            onPreset={(p) => {
              setExpr(p.expr)
              setA(p.a)
              setB(p.b)
            }}
          />
          <Convergence f={f} a={lo} b={hi} method={method} n={n} reference={reference} />
          <p className="px-1 text-[11px] leading-relaxed text-dim">
            Reference uses Simpson&apos;s rule over 2000 samples — a numeric stand-in for the exact integral, not a
            symbolic one. The link always holds the current view.
          </p>
        </aside>
      </div>
    </main>
  )
}
