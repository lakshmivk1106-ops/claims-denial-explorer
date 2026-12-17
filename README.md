# Claims Denial Explorer

A portfolio project for a hypothetical revenue-cycle analyst who needs to find where initial claim denials concentrate and export a cohort for follow-up.

## Run

From this directory run `python -m http.server 8000` and open http://localhost:8000. Or serve this directory on any static host. There are no libraries, APIs, keys, or build steps. To run the analytics tests on Node 18+, use `node --test *.test.mjs`.

## What to try

1. Record the baseline denial rate and adjudicated count.
2. Select Imaging and compare payer-level results. Keep an eye on the denominator: a high rate on a small cohort is less informative.
3. Switch between March and June. The generator intentionally models a higher March denial propensity and a larger pending share in June. These are scenario assumptions, not real-world findings.
4. Export the matching claims to verify totals independently. Reset returns to all claims.

## Definitions

- **Submitted claims:** all synthetic claim rows in the current submission cohort, including pending.
- **Adjudicated claims:** claims whose initial status is paid or denied. A zero denominator displays a dash rather than 0%.
- **Initial denial rate:** initially denied claims divided by adjudicated claims. The unit is the claim, not a claim line or payment. Does not model appeals or final disposition.
- **Denied billed amount:** sum of recorded billed charges on denied claims, not payments, write-offs, expected reimbursement, or lost revenue. Computation uses integer cents; cards round to whole dollars, export retains cents.
- **Reason share:** claims with that primary reason divided by all initial denials in the cohort. Each synthetic denied claim has one primary reason.

The fixed-seed generator creates 981 fictional claims dated January–June 2026. Payer labels and probabilities are invented. No real patient, claims, employer, or provider data is used. This is a demonstration, not operational guidance.
