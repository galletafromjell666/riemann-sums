"use client"

import { METHODS, type Method } from "@/lib/riemann"

export const PRESETS: { label: string; expr: string; a: number; b: number }[] = [
  { label: "x²", expr: "x^2", a: 0, b: 2 },
  { label: "sin x", expr: "sin(x)", a: 0, b: Math.PI },
  { label: "√x", expr: "sqrt(x)", a: 0, b: 4 },
  { label: "1/x", expr: "1/x", a: 0.2, b: 3 },
  { label: "e^-x²", expr: "e^(-x^2)", a: -2, b: 2 },
]

const fmt = (v: number) => {
  if (!Number.isFinite(v)) return "—"
  const abs = Math.abs(v)
  if (abs !== 0 && (abs >= 1e6 || abs < 1e-4)) return v.toExponential(3)
  return v.toFixed(4)
}

type Props = {
  expr: string
  error: string
  onExpr: (v: string) => void
  a: number
  b: number
  onA: (v: number) => void
  onB: (v: number) => void
  n: number
  onN: (v: number) => void
  method: Method
  onMethod: (v: Method) => void
  sum: number
  reference: number
  onPreset: (p: (typeof PRESETS)[number]) => void
}

const field =
  "w-full min-w-0 rounded-lg border border-line bg-sunken px-3 py-2 font-mono text-sm text-ink outline-none transition focus:border-accent/60 focus:ring-2 focus:ring-accent/20"

const eyebrow = "text-[11px] font-medium uppercase tracking-widest text-dim"

export default function Controls(props: Props) {
  const {
    expr, error, onExpr, a, b, onA, onB, n, onN, method, onMethod, sum, reference, onPreset,
  } = props
  const errorPct =
    Number.isFinite(sum) && Number.isFinite(reference) && reference !== 0
      ? Math.abs((sum - reference) / reference) * 100
      : Number.NaN

  return (
    <div className="space-y-5 rounded-2xl border border-line bg-surface/90 p-5 backdrop-blur">
      <div className="space-y-2">
        <label htmlFor="fn" className={eyebrow}>
          f(x)
        </label>
        <input
          id="fn"
          value={expr}
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => onExpr(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? "fn-error" : undefined}
          className={`${field} ${error ? "border-danger/70 focus:border-danger focus:ring-danger/20" : ""}`}
          placeholder="e.g. x^2 + sin(x)"
        />
        {error ? (
          <p id="fn-error" className="font-mono text-xs text-danger">
            {error}
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {PRESETS.map((p) => (
              <button
                key={p.expr}
                type="button"
                onClick={() => onPreset(p)}
                className="rounded-md border border-line px-2 py-1 font-mono text-[11px] text-muted transition hover:border-accent/50 hover:text-accent"
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {(
          [
            ["a", a, onA],
            ["b", b, onB],
          ] as const
        ).map(([label, value, set]) => (
          <div key={label} className="space-y-1.5">
            <label htmlFor={`bound-${label}`} className="font-mono text-xs text-limit">
              {label}
            </label>
            <input
              id={`bound-${label}`}
              type="number"
              step="any"
              value={value}
              onChange={(e) => set(Number(e.target.value))}
              className={field}
            />
          </div>
        ))}
      </div>
      {a >= b && <p className="text-xs text-limit">a should be less than b — drawing with them swapped.</p>}

      <div className="space-y-2">
        <div className="flex items-baseline justify-between">
          <label htmlFor="n" className="font-mono text-xs text-dim">
            n
          </label>
          <input
            type="number"
            min={1}
            max={500}
            value={n}
            aria-label="Number of rectangles"
            onChange={(e) => onN(Math.min(500, Math.max(1, Math.round(Number(e.target.value) || 1))))}
            className="w-20 rounded-md border border-line bg-sunken px-2 py-1 text-right font-mono text-sm text-ink outline-none focus:border-accent/60"
          />
        </div>
        <input
          id="n"
          type="range"
          min={1}
          max={500}
          value={n}
          onChange={(e) => onN(Number(e.target.value))}
          style={{
            backgroundImage: `linear-gradient(to right, var(--accent) ${((n - 1) / 499) * 100}%, var(--track) ${((n - 1) / 499) * 100}%)`,
          }}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-track"
        />
      </div>

      <div>
        <div className={`mb-1.5 ${eyebrow}`}>Method</div>
        <div role="group" aria-label="Rectangle method" className="grid grid-cols-4 gap-1 rounded-lg border border-line bg-sunken p-1">
          {METHODS.map((m) => (
            <button
              key={m.value}
              type="button"
              aria-pressed={method === m.value}
              onClick={() => onMethod(m.value)}
              className={`rounded-md px-1 py-1.5 text-xs font-medium transition ${
                method === m.value
                  ? "bg-accent/20 text-accent ring-1 ring-inset ring-accent/50"
                  : "text-muted hover:text-ink"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-2 border-t border-line pt-4">
        {[
          ["Sum", fmt(sum), "text-ink"],
          ["Reference", fmt(reference), "text-muted"],
          ["Error", Number.isFinite(errorPct) ? `${errorPct.toFixed(2)}%` : "—", "text-accent"],
        ].map(([label, value, tone]) => (
          <div key={label}>
            <dt className="text-[10px] uppercase tracking-widest text-dim">{label}</dt>
            <dd className={`mt-0.5 font-mono text-sm ${tone}`}>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
