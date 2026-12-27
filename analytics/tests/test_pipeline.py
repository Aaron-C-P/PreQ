import json
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import data  # noqa: E402
from calendar_jm import holidays, is_open, next_open_days  # noqa: E402
from models import BASELINES, Regression, backtest, scores, series, splits  # noqa: E402
from run import analyse  # noqa: E402

SHORT = {**data.ASSUMPTIONS, "start": "2025-01-06", "end": "2025-12-19"}


class Calendar(unittest.TestCase):
    def test_known_holidays(self):
        self.assertIn(date(2027, 3, 26), holidays(2027))   # Good Friday
        self.assertIn(date(2027, 2, 10), holidays(2027))   # Ash Wednesday
        self.assertIn(date(2027, 10, 18), holidays(2027))  # Heroes Day
        self.assertIn(date(2027, 12, 27), holidays(2027))

    def test_matches_the_list_the_queue_uses(self):
        config = json.loads((Path(__file__).resolve().parents[2] / "server/config/branches.json").read_text())
        for text in config["holidays"]:
            day = date.fromisoformat(text)
            if day.weekday() < 5:
                self.assertIn(day, holidays(day.year), text)
        self.assertTrue(is_open(date(2026, 12, 28)))

    def test_next_open_days_skip_holidays_and_weekends(self):
        self.assertEqual(next_open_days(date(2026, 12, 31), 2), [date(2027, 1, 4), date(2027, 1, 5)])


class Validation(unittest.TestCase):
    def setUp(self):
        self.frame = data.generate(SHORT)

    def test_generator_repeats_and_is_labelled(self):
        pd.testing.assert_frame_equal(self.frame, data.generate(SHORT))
        self.assertEqual(set(self.frame["source"]), {"synthetic"})

    def test_bad_data_is_rejected(self):
        duplicate = pd.concat([self.frame, self.frame.head(1)])
        negative = self.frame.assign(arrivals=-1)
        mixed = self.frame.copy()
        mixed.loc[0, "source"] = "real"
        for bad in (duplicate, negative, mixed, self.frame.head(0)):
            with self.assertRaises(data.DataError):
                data.validate(bad)

    def test_queue_export_is_summed_by_day(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "arrivals.csv"
            path.write_text("date,hour,branch_id,service_id,arrivals\n"
                            "2026-01-05,9,a,teller,2\n2026-01-05,10,a,cs,3\n")
            self.assertEqual(data.load_csv(path)["arrivals"].tolist(), [5])
            path.write_text("day,count\n1,2\n")
            with self.assertRaises(data.DataError):
                data.load_csv(path)


class Modelling(unittest.TestCase):
    def setUp(self):
        frame = data.generate(SHORT)
        self.values = series(frame[frame["branch_id"] == "hwt-bank"])

    def test_forecasts_do_not_use_the_future(self):
        dev_end, _ = splits(len(self.values))
        model = Regression("boosted").fit(self.values, dev_end - 1)
        targets = list(self.values.index[dev_end: dev_end + 14])
        changed = self.values.copy()
        changed.iloc[dev_end:] = 99999
        for method in (model, *BASELINES.values()):
            np.testing.assert_allclose(method(self.values, dev_end - 1, targets),
                                       method(changed, dev_end - 1, targets))

    def test_calendar_model_learns_the_pattern(self):
        dev_end, val_end = splits(len(self.values))
        model = Regression("calendar").fit(self.values, dev_end - 1)
        naive = scores(backtest(self.values, BASELINES["Same weekday last week"], dev_end, val_end))
        self.assertLess(scores(backtest(self.values, model, dev_end, val_end))["mae"], naive["mae"])

    def test_whole_pipeline(self):
        output, _ = analyse(data.generate(SHORT))
        self.assertEqual(output["source"], "synthetic")
        for branch in output["branches"]:
            self.assertEqual(len(branch["forecast"]), 14)
            for day in branch["forecast"]:
                self.assertLessEqual(day["low"], day["high"])


if __name__ == "__main__":
    unittest.main()
