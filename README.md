# Claims Denial Explorer

An interactive revenue-cycle portfolio project using 981 fictional claims, one row per claim, for January–June 2026. Compare initial denials by submission month, payer and service, examine reasons, and export the filtered cohort.

[Open the live demo](https://venkata-lakshmi-analytics.netlify.app/projects/claims-denial-explorer/)

## Workflow

```mermaid
flowchart TD
  A["981 synthetic claims: one row per claim"] --> B["Filter by submission month, payer and service"]
  B --> C["Count all selected claims as submitted"]
  B --> D["Keep Paid + Denied for the rate"]
  D --> E["Denied / (Paid + Denied) by payer"]
  D --> F["Denied only: reasons and billed charges"]
  B --> G["Export filtered CSV and reconcile totals"]
```

## Definitions and limits

- Submitted: all selected rows, including pending.
- Adjudicated: initially paid or denied. Initial denial rate = denied / adjudicated. With no adjudicated claims, show a dash rather than 0%.
- Denied billed amount is billed charges, not payments or lost revenue. The CSV retains cents.
- Reason share is the count with that primary reason divided by all initially denied claims.
- One unique row per claim in this generator, not a claim line or resubmission. Appeals and final dispositions are not modeled. No real patient, payer or employer data is used. Synthetic patterns do not establish real-world performance or causes.

## Reproduce and validate

1. Serve this folder with `python -m http.server 8000` and open http://localhost:8000. No build or package install required.
2. Run `node --test *.test.mjs` (Node 18+).
3. The unfiltered baseline is 981 submitted, 890 adjudicated, 126 denied (14.2%). Try March + Imaging and export the cohort.
4. Check unique claim IDs, reconcile paid + denied + pending to submitted, and sum payer counts and denial reasons back to the aggregate. Compare rates alongside counts; do not average payer rates.
