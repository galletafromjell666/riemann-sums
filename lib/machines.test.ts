import { describe, expect, test } from "vitest"
import {
  appReducer,
  clampN,
  DEFAULTS,
  encodeShared,
  fnReducer,
  initialAppState,
  parseShared,
  rectTransition,
  type AppState,
  type FnState,
} from "./machines"

const valid: FnState = { status: "valid", expr: "x^2", f: initialAppState.fn.f }

describe("expression machine", () => {
  test("typing moves to editing and keeps the last good function", () => {
    const s = fnReducer(valid, { type: "edit", expr: "x^" })
    expect(s.status).toBe("editing")
    expect(s.f).toBe(valid.f)
    expect(s.expr).toBe("x^")
  })

  test("settling a bad expression is invalid but still draws the old function", () => {
    const s = fnReducer(fnReducer(valid, { type: "edit", expr: "x^" }), { type: "settle" })
    expect(s.status).toBe("invalid")
    expect("error" in s && s.error.length > 0).toBe(true)
    expect(s.f).toBe(valid.f)
  })

  test("settling a good expression replaces f", () => {
    const s = fnReducer(fnReducer(valid, { type: "edit", expr: "x^3" }), { type: "settle" })
    expect(s.status).toBe("valid")
    expect(s.f(2)).toBe(8)
  })

  test("editing again clears the error immediately", () => {
    const bad = fnReducer(fnReducer(valid, { type: "edit", expr: "(" }), { type: "settle" })
    const s = fnReducer(bad, { type: "edit", expr: "(x" })
    expect(s.status).toBe("editing")
  })

  test("a preset is valid without a settle step", () => {
    const s = fnReducer(valid, { type: "preset", expr: "sin(x)" })
    expect(s.status).toBe("valid")
    expect(s.f(0)).toBe(0)
  })

  test("an invalid preset keeps the old function", () => {
    const s = fnReducer(valid, { type: "preset", expr: "sin(" })
    expect(s.status).toBe("invalid")
    expect(s.f).toBe(valid.f)
  })
})

describe("app machine", () => {
  const boot: AppState = initialAppState

  test("starts in boot and only becomes ready via restore", () => {
    expect(boot.phase).toBe("boot")
    const ready = appReducer(boot, { type: "restore", shared: { ...DEFAULTS, expr: "sin(x)", n: 40 } })
    expect(ready.phase).toBe("ready")
    expect(ready.n).toBe(40)
    expect(ready.fn.f(Math.PI / 2)).toBeCloseTo(1, 12)
  })

  test("restore survives a garbage expression by keeping the default function", () => {
    const ready = appReducer(boot, { type: "restore", shared: { ...DEFAULTS, expr: "1/(" } })
    expect(ready.phase).toBe("ready")
    expect(ready.fn.status).toBe("invalid")
    expect(ready.fn.f).toBe(initialAppState.fn.f)
  })

  test("n is always clamped", () => {
    expect(appReducer(boot, { type: "n", n: 0 }).n).toBe(1)
    expect(appReducer(boot, { type: "n", n: 1e9 }).n).toBe(500)
    expect(appReducer(boot, { type: "n", n: 7.6 }).n).toBe(8)
    expect(clampN(Number.NaN)).toBe(1)
  })

  test("bounds are stored raw; the view sorts them", () => {
    const s = appReducer(boot, { type: "bounds", a: 3, b: 1 })
    expect([s.a, s.b]).toEqual([3, 1])
  })

  test("URL round-trips and rejects junk", () => {
    const state: AppState = { ...boot, phase: "ready", a: -1, b: 2.5, n: 33, method: "trapezoid" }
    const params = new URLSearchParams(encodeShared(state))
    expect(parseShared(params)).toEqual({
      expr: state.fn.expr,
      a: -1,
      b: 2.5,
      n: 33,
      method: "trapezoid",
    })
    const junk = parseShared(new URLSearchParams("f=&a=abc&b=Infinity&n=-5&m=wat"))
    expect(junk.a).toBe(DEFAULTS.a)
    expect(junk.b).toBe(DEFAULTS.b)
    expect(junk.n).toBe(1)
    expect(junk.method).toBe(DEFAULTS.method)
    expect(junk.expr).toBe(DEFAULTS.expr)
  })
})

describe("rect transition", () => {
  test("same count, different heights → tween", () => {
    expect(rectTransition([1, 2], [1, 3]).kind).toBe("tween")
  })

  test("same values → snap, so idle renders don't animate", () => {
    expect(rectTransition([1, 2], [1, 2]).kind).toBe("snap")
  })

  test("different count → snap (heights can't be interpolated)", () => {
    expect(rectTransition([1, 2], [1, 2, 3]).kind).toBe("snap")
  })

  test("NaN holes don't cause pointless animations", () => {
    expect(rectTransition([Number.NaN], [Number.NaN]).kind).toBe("snap")
  })
})
