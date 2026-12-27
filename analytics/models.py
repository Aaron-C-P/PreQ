"""Forecasts daily arrivals 1 to 14 open days ahead. Every input is known on the day of the forecast."""
from datetime import date, timedelta

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.linear_model import PoissonRegressor
from statsmodels.tsa.holtwinters import ExponentialSmoothing

from calendar_jm import holidays, is_open, open_days

HORIZON = 14


def series(rows: pd.DataFrame) -> pd.Series:
    """One branch on every open day, with gaps left empty."""
    values = rows.set_index("date")["arrivals"].astype(float)
    return values.reindex(open_days(values.index.min(), values.index.max()))


def calendar_features(day: date, groups: tuple[str, ...]) -> list[float]:
    features: list[float] = []
    if "weekday" in groups:
        features += [float(day.weekday() == n) for n in range(5)]
    if "month" in groups:
        features += [float(day.month == n) for n in range(1, 13)]
    if "holiday" in groups:
        for step in (-1, 1):
            other = day + timedelta(step)
            while other.weekday() >= 5:
                other += timedelta(step)
            features.append(float(other in holidays(other.year)))
    if "payday" in groups:
        # Scheduled dates only: a later change of date is not known when forecasting.
        for pay_day in (25, 15):
            scheduled = day.replace(day=pay_day)
            while not is_open(scheduled):
                scheduled += timedelta(1)
            features += [float(day == scheduled), float((day - scheduled).days == 1)]
        features.append(float(day.weekday() == 4 and day.isocalendar().week % 2 == 0))
    return features


ALL_GROUPS = ("weekday", "month", "holiday", "payday")


def _level(history: np.ndarray) -> float:
    recent = history[~np.isnan(history)][-20:]
    return float(recent.mean()) if len(recent) else 1.0


def _same_weekday(values: pd.Series, origin: int, target: date, count: int) -> float:
    days = values.iloc[: origin + 1]
    matching = days[[d.weekday() == target.weekday() for d in days.index]].dropna()
    return float(matching.tail(count).mean()) if len(matching) else _level(days.to_numpy())


def last_week(values, origin, targets):
    return np.array([_same_weekday(values, origin, t, 1) for t in targets])


def four_week_average(values, origin, targets):
    return np.array([_same_weekday(values, origin, t, 4) for t in targets])


def holt_winters(values, origin, targets):
    history = values.iloc[: origin + 1].interpolate().bfill().to_numpy()
    fit = ExponentialSmoothing(history, seasonal="add", seasonal_periods=5,
                               initialization_method="estimated").fit()
    return np.clip(fit.forecast(len(targets)), 0, None)


class Regression:
    """Predicts arrivals as a ratio of the recent level, from the calendar and recent history."""

    def __init__(self, kind: str, groups: tuple[str, ...] = ALL_GROUPS):
        self.kind, self.groups = kind, groups

    def _inputs(self, values: pd.Series, origin: int, target: date, horizon: int, level: float) -> list[float]:
        features = calendar_features(target, self.groups)
        if self.kind == "boosted":
            features += [horizon, _same_weekday(values, origin, target, 4) / level]
        return features

    def fit(self, values: pd.Series, train_end: int) -> "Regression":
        x, y = [], []
        for origin in range(25, train_end):
            level = _level(values.iloc[: origin + 1].to_numpy())
            for horizon in range(1, HORIZON + 1):
                index = origin + horizon
                if index > train_end or np.isnan(values.iloc[index]):
                    continue
                if self.kind == "calendar" and horizon != 1:
                    continue
                x.append(self._inputs(values, origin, values.index[index], horizon, level))
                y.append(values.iloc[index] / level)
        if self.kind == "calendar":
            self.model = PoissonRegressor(alpha=1e-4, max_iter=1000)
        else:
            self.model = HistGradientBoostingRegressor(
                loss="poisson", max_iter=150, learning_rate=0.05, min_samples_leaf=40, random_state=0)
        self.model.fit(x, y)
        return self

    def __call__(self, values, origin, targets):
        level = _level(values.iloc[: origin + 1].to_numpy())
        x = [self._inputs(values, origin, t, h, level) for h, t in enumerate(targets, 1)]
        return self.model.predict(x) * level


BASELINES = {"Same weekday last week": last_week, "Average of last 4 same weekdays": four_week_average}


def candidates(values: pd.Series, train_end: int) -> dict:
    return {
        **BASELINES,
        "Holt-Winters": holt_winters,
        "Calendar regression": Regression("calendar").fit(values, train_end),
        "Gradient boosting": Regression("boosted").fit(values, train_end),
    }


def backtest(values: pd.Series, model, start: int, end: int, step: int = 3) -> pd.DataFrame:
    """Moves the forecast date forward through [start, end) and scores every distance."""
    rows = []
    for origin in range(start - 1, end - 1, step):
        targets = list(values.index[origin + 1: min(origin + HORIZON + 1, end)])
        predicted = model(values, origin, targets)
        for horizon, (target, guess) in enumerate(zip(targets, predicted), 1):
            actual = values[target]
            if not np.isnan(actual):
                rows.append((target, horizon, actual, float(guess)))
    return pd.DataFrame(rows, columns=["date", "horizon", "actual", "predicted"])


def scores(results: pd.DataFrame) -> dict:
    error = (results["actual"] - results["predicted"]).abs()
    return {"mae": float(error.mean()), "wape": float(error.sum() / results["actual"].sum()),
            "forecasts": int(len(results))}


def splits(length: int) -> tuple[int, int]:
    """Oldest 60% to develop on, next 20% to choose with, newest 20% for one final test."""
    return int(length * 0.6), int(length * 0.8)
