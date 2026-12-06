"use client"

import { useEffect, useMemo, useReducer } from "react"
import Controls from "@/components/controls"
import Convergence from "@/components/convergence"
import RiemannPlot from "@/components/riemann-plot"
import { appReducer, encodeShared, initialAppState, parseShared } from "@/lib/machines"
import { referenceIntegral, riemannSum } from "@/lib/riemann"

export default function Home() {
  const [state, dispatch] = useReducer(appReducer, initialAppState)
  const { fn, a, b, n, method, phase } = state
  const expr = fn.expr
  const error = fn.status === "invalid" ? fn.error : ""

  // boot → ready: apply the shared link once, after hydration.
  useEffect(() => {
    dispatch({ type: "restore", shared: parseShared(new URLSearchParams(window.location.search)) })
  }, [])

  // editing → settle: compile after typing stops. A failed compile keeps the
  // last good function on screen (see fnReducer).
  useEffect(() => {
    if (fn.status !== "editing") return
    const t = setTimeout(() => dispatch({ type: "settle" }), 250)
    return () => clearTimeout(t)
  }, [fn])

  // ready → persist: only ever write after the URL was read.
  useEffect(() => {
    if (phase !== "ready") return
    const t = setTimeout(() => {
      history.replaceState(null, "", `?${encodeShared(state)}`)
    }, 400)
    return () => clearTimeout(t)
  }, [phase, state])

  const lo = Math.min(a, b)
  const hi = Math.max(a, b)
  const sum = useMemo(() => riemannSum(fn.f, lo, hi, n, method), [fn.f, lo, hi, n, method])
  const reference = useMemo(() => referenceIntegral(fn.f, lo, hi), [fn.f, lo, hi])

  return (
    <main className="min-h-dvh bg-[radial-gradient(1100px_520px_at_18%_-12%,#0e1a28_0%,var(--canvas)_58%)] text-ink">
      <div className="mx-auto grid max-w-[1500px] gap-4 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:px-6">
        <section className="relative overflow-hidden rounded-2xl border border-line">
          <RiemannPlot
            f={fn.f}
            a={a}
            b={b}
            n={n}
            method={method}
            onBoundsChange={(na, nb) => dispatch({ type: "bounds", a: na, b: nb })}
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
            onExpr={(value) => dispatch({ type: "edit", expr: value })}
            a={a}
            b={b}
            onA={(value) => dispatch({ type: "bounds", a: value, b })}
            onB={(value) => dispatch({ type: "bounds", a, b: value })}
            n={n}
            onN={(value) => dispatch({ type: "n", n: value })}
            method={method}
            onMethod={(value) => dispatch({ type: "method", method: value })}
            sum={sum}
            reference={reference}
            onPreset={(p) => {
              dispatch({ type: "preset", expr: p.expr })
              dispatch({ type: "bounds", a: p.a, b: p.b })
            }}
          />
          <Convergence f={fn.f} a={lo} b={hi} method={method} n={n} reference={reference} />
          <p className="px-1 text-[11px] leading-relaxed text-dim">
            Reference uses Simpson&apos;s rule over 2000 samples — a numeric stand-in for the exact integral, not a
            symbolic one. The link always holds the current view.
          </p>
        </aside>
      </div>
    </main>
  )
}
