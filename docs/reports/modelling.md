# Modelling report

> **SYNTHETIC DATA.** These numbers show that the software works. They are not evidence about any real branch, and the models are rediscovering patterns written into the generator.


## Method

- Target: customers arriving per branch per open day, 1 to 14 open days ahead.
- Splits by time: oldest 60% to develop, next 20% to choose a model, newest 20% for one final test.
- The forecast date moves forward three days at a time and every distance is scored.
- A model replaces the best baseline only if its validation MAE is at least 5% lower and it
  does not lose on the final test.
- The range is the 10th to 90th percentile of validation misses, so it aims to hold 80% of outcomes.
- Only scheduled pay dates are used as inputs, never dates that were changed later.

## hwt-bank

Chosen: **Calendar regression** (beat the best baseline).

Validation:

| Method | MAE | WAPE |
|---|---|---|
| Same weekday last week | 58.3 | 25.8% |
| Average of last 4 same weekdays | 51.1 | 22.6% |
| Holt-Winters | 55.3 | 24.5% |
| Calendar regression | 42.6 | 18.8% |
| Gradient boosting | 43.1 | 19.0% |

Final test from 2026-03-12: MAE 35.0, WAPE 15.1% (best baseline MAE 42.9). The 80% range held 90% of actual days.

Calendar inputs added one group at a time (calendar regression, validation):

| Inputs | MAE |
|---|---|
| weekday | 48.3 |
| weekday + month | 45.1 |
| weekday + month + holiday | 45.5 |
| weekday + month + holiday + payday | 42.6 |

## kgn-office

Chosen: **Calendar regression** (beat the best baseline).

Validation:

| Method | MAE | WAPE |
|---|---|---|
| Same weekday last week | 25.7 | 27.8% |
| Average of last 4 same weekdays | 21.8 | 23.7% |
| Holt-Winters | 21.7 | 23.6% |
| Calendar regression | 18.7 | 20.3% |
| Gradient boosting | 20.2 | 21.9% |

Final test from 2026-03-12: MAE 14.4, WAPE 15.1% (best baseline MAE 17.1). The 80% range held 91% of actual days.

Calendar inputs added one group at a time (calendar regression, validation):

| Inputs | MAE |
|---|---|
| weekday | 20.4 |
| weekday + month | 19.9 |
| weekday + month + holiday | 19.5 |
| weekday + month + holiday + payday | 18.7 |

## mobay-bank

Chosen: **Calendar regression** (beat the best baseline).

Validation:

| Method | MAE | WAPE |
|---|---|---|
| Same weekday last week | 39.4 | 25.8% |
| Average of last 4 same weekdays | 33.3 | 21.8% |
| Holt-Winters | 35.1 | 23.0% |
| Calendar regression | 27.2 | 17.8% |
| Gradient boosting | 27.3 | 17.9% |

Final test from 2026-03-12: MAE 24.4, WAPE 15.6% (best baseline MAE 27.4). The 80% range held 86% of actual days.

Calendar inputs added one group at a time (calendar regression, validation):

| Inputs | MAE |
|---|---|
| weekday | 30.5 |
| weekday + month | 29.6 |
| weekday + month + holiday | 28.8 |
| weekday + month + holiday + payday | 27.2 |

## Limits

- No real Jamaican branch data has been used.

- Economic indicators are not included: they move monthly or slower.

- Staffing figures in the app are a calculator from forecasts and assumed service time, not a validated staffing model.

- Queue waiting-time prediction, anomaly detection and branch ranking need real branch records.
