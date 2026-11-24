import { expect, test } from "vitest"
import { compileFn, rects, referenceIntegral, riemannSum, yRange } from "./riemann"

const x2 = compileFn("x^2")
const sin = compileFn("sin(x)")

test("compiles mathjs expressions, including implicit multiplication", () => {
  expect(compileFn("2x")(3)).toBe(6)
  expect(x2(3)).toBe(9)
})

test("undefined values become NaN instead of throwing", () => {
  expect(compileFn("1/x")(0)).toBeNaN()
  expect(compileFn("sqrt(x)")(-1)).toBeNaN()
})

test("midpoint with n=1 on x^2 over [0,1] is exactly 0.25", () => {
  expect(riemannSum(x2, 0, 1, 1, "midpoint")).toBeCloseTo(0.25, 12)
})

test("left sum with n=2 on x over [0,1] is 0.25", () => {
  expect(riemannSum(compileFn("x"), 0, 1, 2, "left")).toBeCloseTo(0.25, 12)
})

test("sums converge to the true integrals", () => {
  expect(riemannSum(x2, 0, 1, 1000, "midpoint")).toBeCloseTo(1 / 3, 4)
  expect(riemannSum(sin, 0, Math.PI, 1000, "trapezoid")).toBeCloseTo(2, 4)
})

test("trapezoid equals the average of the endpoint heights", () => {
  const rs = rects(x2, 0, 1, 1, "trapezoid")
  expect(rs[0]).toEqual({ x0: 0, x1: 1, h0: 0, h1: 1 })
})

test("sum is NaN when a sample is undefined", () => {
  expect(riemannSum(compileFn("1/x"), 0, 1, 10, "left")).toBeNaN()
})

test("reference integral and y range stay usable", () => {
  expect(referenceIntegral(x2, 0, 1)).toBeCloseTo(1 / 3, 6)
  const [lo, hi] = yRange(compileFn("1/x"), 0, 1)
  expect(lo).toBeLessThanOrEqual(0)
  expect(Number.isFinite(hi)).toBe(true)
})
