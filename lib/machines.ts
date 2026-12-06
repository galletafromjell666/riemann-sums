import { compileFn, METHODS, type Method } from "./riemann"

export type Fn = (x: number) => number

/* ────────────────────────────────────────────────────────────────────────────
 * Machine 1: expression evaluation.
 *
 * While you type, the previously compiled function keeps drawing the graph.
 * A function is only replaced by a compile that succeeded, so `f` is always
 * callable and `error` only exists in the `invalid` state — no combination of
 * "new f + old error" is representable.
 * ──────────────────────────────────────────────────────────────────────────── */

export type FnState =
  | { status: "valid"; expr: string; f: Fn }
  | { status: "editing"; expr: string; f: Fn }
  | { status: "invalid"; expr: string; f: Fn; error: string }

export type FnEvent =
  | { type: "edit"; expr: string }
  | { type: "settle" }
  | { type: "preset"; expr: string }

export function fnReducer(state: FnState, event: FnEvent): FnState {
  switch (event.type) {
    case "edit": {
      if (event.expr === state.expr) return state
      return { status: "editing", expr: event.expr, f: state.f }
    }
    case "settle":
      return compileOrKeep(state.expr, state.f)
    case "preset":
      return compileOrKeep(event.expr, state.f)
  }
}

export function compileOrKeep(expr: string, previous: Fn): FnState {
  try {
    return { status: "valid", expr, f: compileFn(expr) }
  } catch (e) {
    return {
      status: "invalid",
      expr,
      f: previous,
      error: e instanceof Error ? e.message : "Invalid expression",
    }
  }
}

/* ────────────────────────────────────────────────────────────────────────────
 * Machine 2: boot + shared view.
 *
 * `boot` means "server defaults are on screen, the URL has not been read yet".
 * The URL writer only fires in `ready`, so it can never overwrite a shared link
 * with defaults before the link was restored.
 * ──────────────────────────────────────────────────────────────────────────── */

export const MAX_RECTS = 500

/** The part of the state that belongs in the URL. */
export type Shared = { expr: string; a: number; b: number; n: number; method: Method }

export const DEFAULTS: Shared = { expr: "x^2", a: 0, b: 2, n: 10, method: "left" }

export type AppState = {
  phase: "boot" | "ready"
  fn: FnState
  a: number
  b: number
  n: number
  method: Method
}

export type AppEvent =
  | FnEvent
  | { type: "restore"; shared: Shared }
  | { type: "bounds"; a: number; b: number }
  | { type: "n"; n: number }
  | { type: "method"; method: Method }

export const clampN = (v: number) =>
  Number.isFinite(v) ? Math.min(MAX_RECTS, Math.max(1, Math.round(v))) : 1

export const initialAppState: AppState = {
  phase: "boot",
  fn: { status: "valid", expr: DEFAULTS.expr, f: compileFn(DEFAULTS.expr) },
  a: DEFAULTS.a,
  b: DEFAULTS.b,
  n: DEFAULTS.n,
  method: DEFAULTS.method,
}

export function appReducer(state: AppState, event: AppEvent): AppState {
  switch (event.type) {
    case "edit":
    case "settle":
    case "preset":
      return { ...state, fn: fnReducer(state.fn, event) }
    case "bounds":
      return { ...state, a: event.a, b: event.b }
    case "n":
      return { ...state, n: clampN(event.n) }
    case "method":
      return { ...state, method: event.method }
    case "restore":
      return {
        phase: "ready",
        fn: compileOrKeep(event.shared.expr, initialAppState.fn.f),
        a: event.shared.a,
        b: event.shared.b,
        n: clampN(event.shared.n),
        method: event.shared.method,
      }
  }
}

export function parseShared(params: URLSearchParams): Shared {
  const num = (key: string, fallback: number) => {
    const raw = params.get(key)
    if (raw === null || raw.trim() === "") return fallback
    const v = Number(raw)
    return Number.isFinite(v) ? v : fallback
  }
  const m = params.get("m")
  return {
    expr: params.get("f") || DEFAULTS.expr,
    a: num("a", DEFAULTS.a),
    b: num("b", DEFAULTS.b),
    n: clampN(num("n", DEFAULTS.n)),
    method: METHODS.some((x) => x.value === m) ? (m as Method) : DEFAULTS.method,
  }
}

export function encodeShared(state: AppState): string {
  return new URLSearchParams({
    f: state.fn.expr,
    a: String(state.a),
    b: String(state.b),
    n: String(state.n),
    m: state.method,
  }).toString()
}

/* ────────────────────────────────────────────────────────────────────────────
 * Machine 3: how the rectangle path transitions.
 *
 * Heights can only be interpolated between equal-length arrays. A different
 * rect count is a snap (the UI crossfades it); equal heights are also a snap so
 * idle re-renders never start an animation loop.
 * ──────────────────────────────────────────────────────────────────────────── */

export type RectPlan = { kind: "snap"; to: number[] } | { kind: "tween"; from: number[]; to: number[] }

export function rectTransition(from: number[], to: number[]): RectPlan {
  if (from.length !== to.length) return { kind: "snap", to }
  for (let i = 0; i < to.length; i++) {
    if (!Object.is(from[i], to[i])) return { kind: "tween", from, to }
  }
  return { kind: "snap", to }
}
