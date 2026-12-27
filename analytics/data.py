"""Loading, generating and validating daily arrival counts: columns date, branch_id, arrivals, source."""
import json
from datetime import date, timedelta
from pathlib import Path

import numpy as np
import pandas as pd

from calendar_jm import holidays, open_days

HERE = Path(__file__).parent
ASSUMPTIONS = json.loads((HERE / "assumptions.json").read_text(encoding="utf-8"))


class DataError(ValueError):
    pass


def _first_open_on_or_after(day: date) -> date:
    while day.weekday() >= 5 or day in holidays(day.year):
        day += timedelta(1)
    return day


def _near_holiday(day: date) -> bool:
    for step in (-1, 1):
        other = day + timedelta(step)
        while other.weekday() >= 5:
            other += timedelta(step)
        if other in holidays(other.year):
            return True
    return False


def generate(rules: dict = ASSUMPTIONS) -> pd.DataFrame:
    rng = np.random.default_rng(rules["seed"])
    start, end = date.fromisoformat(rules["start"]), date.fromisoformat(rules["end"])
    shock = rules["shock"]
    shock_start, shock_end = date.fromisoformat(shock["start"]), date.fromisoformat(shock["end"])
    rows = []
    for branch, setting in rules["branches"].items():
        for day in open_days(start, end):
            level = setting["base"] * rules["weekday"]["values"][day.weekday()]
            level *= 1 + rules["trend_per_year"]["value"] * (day - start).days / 365
            payday = _first_open_on_or_after(day.replace(day=rules["payday"]["day"]))
            if 0 <= (day - payday).days <= 1:
                level *= 1 + rules["payday"]["uplift"]
            if day.weekday() == 4 and day.isocalendar().week % 2 == 0:
                level *= 1 + rules["fortnightly"]["uplift"]
            if day == _first_open_on_or_after(day.replace(day=rules["nis_pension"]["day"])):
                level *= 1 + rules["nis_pension"]["uplift"]
            if day.month == 12:
                level *= 1 + rules["december"]["uplift"]
            if _near_holiday(day):
                level *= 1 + rules["around_holiday"]["uplift"]
            if shock_start <= day <= shock_end:
                level *= shock["multiplier"]
            shape = rules["noise_shape"]["value"]
            count = int(rng.poisson(rng.gamma(shape, level / shape)))
            if rng.random() >= rules["missing_rate"]["value"]:
                rows.append((day, branch, count, "synthetic"))
    return pd.DataFrame(rows, columns=["date", "branch_id", "arrivals", "source"])


def load_csv(path: str | Path, source: str = "real") -> pd.DataFrame:
    """Reads daily counts, including the queue's own export (date,hour,branch_id,service_id,arrivals)."""
    raw = pd.read_csv(path)
    missing = {"date", "branch_id", "arrivals"} - set(raw.columns)
    if missing:
        raise DataError(f"Missing columns: {', '.join(sorted(missing))}")
    if "hour" in raw.columns:
        raw = raw.groupby(["date", "branch_id"], as_index=False)["arrivals"].sum()
    frame = raw[["date", "branch_id", "arrivals"]].copy()
    try:
        frame["date"] = pd.to_datetime(frame["date"], format="%Y-%m-%d").dt.date
    except ValueError as error:
        raise DataError(f"Dates must be YYYY-MM-DD: {error}") from error
    frame["source"] = source
    return frame


def validate(frame: pd.DataFrame) -> dict:
    """Rejects unusable data; returns a quality summary for anything usable."""
    if frame.empty:
        raise DataError("No rows")
    if frame[["date", "branch_id", "arrivals", "source"]].isna().any().any():
        raise DataError("Empty values")
    if not pd.api.types.is_numeric_dtype(frame["arrivals"]):
        raise DataError("Arrivals must be numbers")
    if (frame["arrivals"] < 0).any() or (frame["arrivals"] % 1 != 0).any():
        raise DataError("Arrivals must be whole numbers of zero or more")
    if frame.duplicated(["date", "branch_id"]).any():
        raise DataError("More than one row for a branch and date")
    if not set(frame["source"]) <= {"synthetic", "real"}:
        raise DataError("Every row needs a source of 'synthetic' or 'real'")
    if frame["source"].nunique() > 1:
        raise DataError("Real and synthetic rows must never be mixed")

    branches = {}
    for branch, rows in frame.groupby("branch_id"):
        expected = set(open_days(rows["date"].min(), rows["date"].max()))
        present = set(rows["date"])
        middle = rows["arrivals"].median()
        spread = (rows["arrivals"] - middle).abs().median() or 1
        branches[branch] = {
            "rows": int(len(rows)),
            "first": str(rows["date"].min()),
            "last": str(rows["date"].max()),
            "missingOpenDays": len(expected - present),
            "rowsOnClosedDays": len(present - expected),
            "unusualDays": int(((rows["arrivals"] - middle).abs() > 5 * spread).sum()),
        }
    return {"source": frame["source"].iloc[0], "rows": int(len(frame)), "branches": branches}
