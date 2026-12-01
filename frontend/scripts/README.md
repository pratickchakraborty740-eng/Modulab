# Verification harness

`verify.ts` exercises the simulation, adaptive engine and ML modules directly in Node,
outside React, so the maths can be checked without clicking through the UI.

Run it with:

```bash
npx esbuild scripts/verify.ts --bundle --platform=node --format=esm --outfile=/tmp/verify.mjs && node /tmp/verify.mjs
```

It checks: measured BER across SNR, monotonicity, scheme ordering, the
reliability-before-efficiency invariant of the decision engine, that explanations are
generated rather than hard-coded, the adaptation timeline, dataset/CSV output, and
held-out ML accuracy with a real decision path.
