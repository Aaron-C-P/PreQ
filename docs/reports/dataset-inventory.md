# Dataset inventory

No public record of customer arrivals, queue times or staffing for a Jamaican bank branch has been found.

| Dataset | Contents | Status in this repository |
|---|---|---|
| Synthetic branch arrivals (`analytics/data.py`, `assumptions.json`) | Daily counts for three fictional branches, 2023 to 2026 | **Used.** Invented; every assumption is listed with its source or "assumed, no source" |
| Queue export (`/api/staff/arrivals.csv`) | Date, hour, branch, service, count of check-ins | Accepted by `run.py --csv`; no real records collected yet |
| Partner branch counts | Date, branch code, customers served | **Needed.** Not obtained |
| [BOJ Payment System Data Bulletin](https://boj.org.jm/) | National monthly ATM and payment volumes | Not loaded. Only used to size the assumed December effect; ATM use is not branch visits |
| [Technion AnonymousBank](https://see-center.iem.technion.ac.il/databases/) | Israeli bank call-centre calls, 1999 | **Not downloaded or tested.** The planned real-data check of the method is still open |
| [STATIN](https://statinja.gov.jm/) | Prices, labour force | Not used: too infrequent to explain daily changes |
| Jamaican holidays (`analytics/calendar_jm.py`) | Computed by rule | Used. Confirm each year with official notices |

## Using your own data

A CSV with `date` (YYYY-MM-DD), `branch_id` and `arrivals`, at least 120 open days per branch (24 months is far
better). No names, account numbers or other personal details.

```
python analytics/run.py --csv counts.csv
```
