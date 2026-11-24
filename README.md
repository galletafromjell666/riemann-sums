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
