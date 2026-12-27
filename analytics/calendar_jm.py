"""Jamaican public holidays computed by rule. Confirm against official notices before real use."""
from datetime import date, timedelta


def easter(year: int) -> date:
    a, b, c = year % 19, year // 100, year % 100
    d, e = divmod(b, 4)
    g = (8 * b + 13) // 25
    h = (19 * a + b - d - g + 15) % 30
    i, k = divmod(c, 4)
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 19 * l) // 433
    month = (h + l - 7 * m + 90) // 25
    day = (h + l - 7 * m + 33 * month + 19) % 32
    return date(year, month, day)


def _observed(day: date) -> date:
    return day + timedelta(days=1) if day.weekday() == 6 else day


def holidays(year: int) -> set[date]:
    sunday = easter(year)
    october = date(year, 10, 1)
    heroes = october + timedelta(days=(7 - october.weekday()) % 7 + 14)
    labour = date(year, 5, 23)
    if labour.weekday() >= 5:
        labour += timedelta(days=7 - labour.weekday())
    christmas, boxing = date(year, 12, 25), date(year, 12, 26)
    fixed = {_observed(date(year, m, d)) for m, d in ((1, 1), (8, 1), (8, 6))}
    days = fixed | {sunday - timedelta(46), sunday - timedelta(2), sunday + timedelta(1), labour, heroes}
    days |= {christmas, boxing}
    # Only a Sunday holiday moves to a weekday; a Saturday one is not replaced.
    if 6 in (christmas.weekday(), boxing.weekday()):
        days.add(date(year, 12, 27))
    return days


def is_open(day: date) -> bool:
    return day.weekday() < 5 and day not in holidays(day.year)


def open_days(start: date, end: date) -> list[date]:
    return [start + timedelta(n) for n in range((end - start).days + 1) if is_open(start + timedelta(n))]


def next_open_days(after: date, count: int) -> list[date]:
    found: list[date] = []
    day = after
    while len(found) < count:
        day += timedelta(1)
        if is_open(day):
            found.append(day)
    return found
