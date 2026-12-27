"""Runs the whole pipeline: load or generate, validate, explore, evaluate, forecast, write reports.

    python analytics/run.py                      synthetic demonstration (writes the app's data)
    python analytics/run.py --csv counts.csv     evaluate your own daily counts (writes to analytics/output)
"""
import argparse
import json
from pathlib import Path

import numpy as np

import data
from calendar_jm import next_open_days
from models import (ALL_GROUPS, BASELINES, HORIZON, Regression, backtest, candidates, scores, series, splits)

ROOT = Path(__file__).resolve().parent.parent
PASS_MARK = 0.05
MINIMUM_DAYS = 120
WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def evaluate(values):
    """Chooses on validation, then scores the choice once on the untouched newest data."""
    dev_end, val_end = splits(len(values))
    fitted = candidates(values, dev_end - 1)
    validation = {name: backtest(values, model, dev_end, val_end) for name, model in fitted.items()}
    mae = {name: scores(result)["mae"] for name, result in validation.items()}
    baseline = min(BASELINES, key=mae.get)
    best = min(mae, key=mae.get)
    chosen = best if mae[best] <= mae[baseline] * (1 - PASS_MARK) else baseline

    refitted = candidates(values, val_end - 1)
    test = {name: backtest(values, refitted[name], val_end, len(values)) for name in {chosen, baseline}}
    if chosen != baseline and scores(test[chosen])["mae"] > scores(test[baseline])["mae"]:
        outcome = f"{chosen} passed validation but lost to the baseline on the final test"
        chosen = baseline
    else:
        outcome = "beat the best baseline" if chosen != baseline else "no model cleared the pass mark"

    # An 80% range from how far validation forecasts missed, as a ratio.
    ratio = validation[chosen]["actual"] / np.maximum(validation[chosen]["predicted"], 1)
    low, high = float(ratio.quantile(0.1)), float(ratio.quantile(0.9))
    final = test[chosen]
    covered = ((final["actual"] >= final["predicted"] * low) & (final["actual"] <= final["predicted"] * high)).mean()
    by_horizon = [round(scores(final[final["horizon"] == h])["mae"], 1) for h in sorted(final["horizon"].unique())]
    return {
        "model": chosen, "baseline": baseline, "outcome": outcome, "range": (low, high),
        "validation": {name: scores(result) for name, result in validation.items()},
        "test": scores(final), "baselineTest": scores(test[baseline]),
        "coverage": float(covered), "maeByHorizon": by_horizon,
        "testFrom": str(values.index[val_end]), "validationFrom": str(values.index[dev_end]),
    }


def drivers(values):
    """Validation error as each group of calendar inputs is added."""
    dev_end, val_end = splits(len(values))
    out = []
    for count in range(1, len(ALL_GROUPS) + 1):
        groups = ALL_GROUPS[:count]
        model = Regression("calendar", groups).fit(values, dev_end - 1)
        out.append((" + ".join(groups), scores(backtest(values, model, dev_end, val_end))["mae"]))
    return out


def forecast(values, result):
    final = candidates(values, len(values) - 1)[result["model"]]
    targets = next_open_days(values.index[-1], HORIZON)
    low, high = result["range"]
    return [{"date": str(day), "expected": round(float(p)), "low": round(float(p) * low),
             "high": round(float(p) * high)} for day, p in zip(targets, final(values, len(values) - 1, targets))]


def analyse(frame):
    quality = data.validate(frame)
    branches, extra = [], {}
    for branch, rows in frame.groupby("branch_id"):
        values = series(rows)
        if len(values) < MINIMUM_DAYS:
            raise data.DataError(f"{branch}: needs at least {MINIMUM_DAYS} open days, has {len(values)}")
        result = evaluate(values)
        known = values.dropna()
        weekday = [round(float(known[[d.weekday() == n for d in known.index]].mean())) for n in range(5)]
        month = [round(float(known[[d.month == n for d in known.index]].mean())) if
                 any(d.month == n for d in known.index) else None for n in range(1, 13)]
        low, high = result.pop("range")
        branches.append({
            "id": branch, "forecast": forecast(values, {**result, "range": (low, high)}),
            "history": [{"date": str(d), "arrivals": int(v)} for d, v in known.tail(90).items()],
            "weekdayAverage": weekday, "monthAverage": month, "evaluation": result,
        })
        extra[branch] = drivers(values)
    return {"source": quality["source"], "generatedFrom": max(q["last"] for q in quality["branches"].values()),
            "averageMinutes": data.ASSUMPTIONS["average_minutes"]["value"],
            "branches": branches, "quality": quality}, extra


def table(header, rows):
    lines = ["| " + " | ".join(header) + " |", "|" + "---|" * len(header)]
    lines += ["| " + " | ".join(str(c) for c in row) + " |" for row in rows]
    return "\n".join(lines)


def write_reports(folder: Path, output: dict, extra: dict):
    folder.mkdir(parents=True, exist_ok=True)
    synthetic = output["source"] == "synthetic"
    warning = ("> **SYNTHETIC DATA.** These numbers show that the software works. They are not evidence about "
               "any real branch, and the models are rediscovering patterns written into the generator.\n"
               if synthetic else "> Results from user-supplied data.\n")

    eda = ["# Exploratory data analysis", warning, "## Data quality", table(
        ["Branch", "Rows", "From", "To", "Missing open days", "Closed-day rows", "Unusual days"],
        [[b, q["rows"], q["first"], q["last"], q["missingOpenDays"], q["rowsOnClosedDays"], q["unusualDays"]]
         for b, q in output["quality"]["branches"].items()])]
    eda += ["## Average arrivals by weekday", table(
        ["Branch", *WEEKDAYS], [[b["id"], *b["weekdayAverage"]] for b in output["branches"]])]
    eda += ["## Average arrivals by month", table(
        ["Branch", *MONTHS], [[b["id"], *[m if m is not None else "-" for m in b["monthAverage"]]]
                              for b in output["branches"]])]
    (folder / "eda.md").write_text("\n\n".join(eda) + "\n", encoding="utf-8")

    model = ["# Modelling report", warning, f"""## Method

- Target: customers arriving per branch per open day, 1 to {HORIZON} open days ahead.
- Splits by time: oldest 60% to develop, next 20% to choose a model, newest 20% for one final test.
- The forecast date moves forward three days at a time and every distance is scored.
- A model replaces the best baseline only if its validation MAE is at least {PASS_MARK:.0%} lower and it
  does not lose on the final test.
- The range is the 10th to 90th percentile of validation misses, so it aims to hold 80% of outcomes.
- Only scheduled pay dates are used as inputs, never dates that were changed later."""]
    for b in output["branches"]:
        e = b["evaluation"]
        model += [f"## {b['id']}", f"Chosen: **{e['model']}** ({e['outcome']}).",
                  "Validation:", table(["Method", "MAE", "WAPE"], [
                      [n, f"{s['mae']:.1f}", f"{s['wape']:.1%}"] for n, s in e["validation"].items()]),
                  f"Final test from {e['testFrom']}: MAE {e['test']['mae']:.1f}, WAPE {e['test']['wape']:.1%} "
                  f"(best baseline MAE {e['baselineTest']['mae']:.1f}). The 80% range held "
                  f"{e['coverage']:.0%} of actual days.",
                  "Calendar inputs added one group at a time (calendar regression, validation):",
                  table(["Inputs", "MAE"], [[n, f"{m:.1f}"] for n, m in extra[b["id"]]])]
    model += ["## Limits", "- No real Jamaican branch data has been used." if synthetic else
              "- Results apply only to the supplied data.",
              "- Economic indicators are not included: they move monthly or slower.",
              "- Staffing figures in the app are a calculator from forecasts and assumed service time, "
              "not a validated staffing model.",
              "- Queue waiting-time prediction, anomaly detection and branch ranking need real branch records."]
    (folder / "modelling.md").write_text("\n\n".join(model) + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--csv", help="daily counts with columns date,branch_id,arrivals")
    args = parser.parse_args()
    if args.csv:
        folder = ROOT / "analytics" / "output"
        output, extra = analyse(data.load_csv(args.csv))
        target = folder / "forecast.json"
    else:
        folder = ROOT / "docs" / "reports"
        output, extra = analyse(data.generate())
        target = ROOT / "public" / "forecast.json"
    write_reports(folder, output, extra)
    target.write_text(json.dumps(output, separators=(",", ":")), encoding="utf-8")
    for branch in output["branches"]:
        e = branch["evaluation"]
        print(f"{branch['id']}: {e['model']} test MAE {e['test']['mae']:.1f} "
              f"(baseline {e['baselineTest']['mae']:.1f}), range held {e['coverage']:.0%}")
    print(f"Wrote {target} and reports in {folder}")


if __name__ == "__main__":
    main()
