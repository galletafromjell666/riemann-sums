# Riemann sums

Type a function, drag the interval bounds, and watch left/right/midpoint/trapezoid rectangles converge on the integral.

- **Graph** — [Mafs](https://mafs.dev) (math-space SVG, pan/zoom, draggable `a`/`b`).
- **Expressions** — [mathjs](https://mathjs.org) (`x^2`, `sin(x)`, `e^(-x^2)`, implicit `2x`).
- **Convergence strip** — [recharts](https://recharts.org), sum vs. n.
- Reference integral is Simpson's rule over 2000 samples, not symbolic.

```bash
pnpm install
pnpm dev     # http://localhost:3000
pnpm test    # math lib checks
pnpm build
```

State lives in the URL: `/?f=x^2&a=0&b=2&n=10&m=midpoint` (`m`: `left` | `right` | `midpoint` | `trapezoid`).
Palette tokens are at the top of `app/globals.css`; change them there, not in components.

## State

`lib/machines.ts` holds the only state logic; reducers are pure and tested in `lib/machines.test.ts`.
The page dispatches events and renders — it owns no state transitions.

1. **Expression** (`fnReducer`) — `valid | editing | invalid`. `f` is only replaced by a successful compile, so `error` can never coexist with a stale function. Typing moves to `editing`; a 250 ms settle compiles.
2. **Boot + shared view** (`appReducer`) — `boot → ready`. The URL is read once on mount and only written in `ready`, so defaults can never overwrite a shared link.
3. **Rectangle transition** (`rectTransition`) — `snap | tween`. Equal counts tween heights; a new count snaps and crossfades.

Left implicit on purpose: interval validity is a derived predicate (`Math.min/Max` plus a warning), convergence data is a pure projection of `n`, and pan/zoom is Mafs' camera. Nothing to add there.
