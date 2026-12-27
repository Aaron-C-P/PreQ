# Roadmap

## Done
- Pre-queue: remote join, in-branch check-in, staff desk, priority lane, wait range, anonymous arrival export.
- Forecasting pipeline with validation, baselines, models, time-ordered testing and a Forecast page.

## Not done, and what each needs
| Item | Needs |
|---|---|
| Real-data test of the method | The Technion call-centre files, or a partner's daily counts |
| Evidence for Jamaican branches | A partner institution's written permission and branch counts |
| Hourly forecasts, waiting-time prediction, anomaly alerts, branch comparison | Timestamped real branch records |
| Real accounts on the hosted site | Deploying `firestore.rules`, changing the old passwords, then building without `--mode demo` |
| A production queue store | A database; the hosted demo keeps the queue in Vercel's runtime cache, which can drop it (the account's Blob allowance is used up) |
| Stronger abuse protection | Per-device limits or a CAPTCHA on joining; the current limit is per server instance |
