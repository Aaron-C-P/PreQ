import React, { useEffect, useState } from 'react';
import {
  BarElement, CategoryScale, Chart as ChartJS, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { downloadCsv } from '../utils/csv';
import { useDark } from '../theme/useTheme';

ChartJS.register(BarElement, CategoryScale, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip);

// Written by analytics/run.py into public/forecast.json.
interface Score { mae: number; wape: number }
interface Day { date: string; expected: number; low: number; high: number }
interface BranchForecast {
  id: string;
  forecast: Day[];
  history: { date: string; arrivals: number }[];
  weekdayAverage: number[];
  monthAverage: (number | null)[];
  evaluation: {
    model: string; baseline: string; outcome: string; coverage: number; testFrom: string;
    validation: Record<string, Score>; test: Score; baselineTest: Score; maeByHorizon: number[];
  };
}
interface Quality {
  rows: number; first: string; last: string; missingOpenDays: number; rowsOnClosedDays: number; unusualDays: number;
}
interface Data {
  source: 'synthetic' | 'real';
  generatedFrom: string;
  averageMinutes: number;
  branches: BranchForecast[];
  quality: { branches: Record<string, Quality> };
}

const NAMES: Record<string, string> = {
  'hwt-bank': 'Sample Bank - Half Way Tree',
  'mobay-bank': 'Sample Bank - Montego Bay',
  'kgn-office': 'Sample Service Office - Kingston',
};
const OPEN_MINUTES: Record<string, number> = { 'hwt-bank': 360, 'mobay-bank': 360, 'kgn-office': 420 };
const BAND = 'rgba(42, 120, 214, 0.18)';
const chartOptions = (dark: boolean) => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index' as const, intersect: false },
  plugins: { legend: { display: false } },
  scales: {
    x: { ticks: { color: dark ? '#94a3b8' : '#64748b' }, grid: { display: false } },
    y: { beginAtZero: true, ticks: { precision: 0, color: dark ? '#94a3b8' : '#64748b' }, grid: { color: dark ? '#1e293b' : '#e2e8f0' } },
  },
});

const short = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-JM', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

const Card: React.FC<{ title: string; note?: string; children: React.ReactNode }> = ({ title, note, children }) => (
  <section className="card p-4 space-y-3">
    <h2 className="font-semibold text-gray-900 dark:text-white">{title}</h2>
    {note && <p className="text-sm text-gray-500 dark:text-slate-400">{note}</p>}
    {children}
  </section>
);

const Table: React.FC<{ head: string[]; rows: (string | number)[][] }> = ({ head, rows }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-sm text-left">
      <thead className="text-gray-500 dark:text-slate-400">
        <tr>{head.map((h) => <th key={h} className="py-1 pr-4 font-medium">{h}</th>)}</tr>
      </thead>
      <tbody className="divide-y text-gray-900 dark:text-white">
        {rows.map((row, i) => (
          <tr key={i}>{row.map((cell, j) => <td key={j} className="py-1 pr-4 tabular-nums">{cell}</td>)}</tr>
        ))}
      </tbody>
    </table>
  </div>
);

const ForecastView: React.FC = () => {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [id, setId] = useState('');
  const [minutes, setMinutes] = useState<number | null>(null);
  const [busy, setBusy] = useState(80);
  const dark = useDark();

  useEffect(() => {
    fetch('/forecast.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then(setData)
      .catch(() => setError('The forecast could not be loaded.'));
  }, []);

  if (error) return <p role="alert" className="text-red-700 dark:text-red-300">{error}</p>;
  if (!data) return <p className="text-gray-500 dark:text-slate-400">Loading forecast…</p>;

  const branch = data.branches.find((b) => b.id === id) ?? data.branches[0];
  const base = chartOptions(dark);
  const BLUE = dark ? '#3987e5' : '#2a78d6';
  const e = branch.evaluation;
  const service = minutes ?? data.averageMinutes;
  const open = OPEN_MINUTES[branch.id] ?? 360;
  const tellers = (arrivals: number) =>
    service > 0 && busy > 0 ? Math.ceil((arrivals * service) / (open * (busy / 100))) : '-';
  const quality = data.quality.branches[branch.id];

  return (
    <div className="space-y-4">
      {data.source === 'synthetic' && (
        <p className="p-3 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 text-sm">
          <strong>Synthetic data.</strong> Every number on this page comes from invented branch records. It shows that
          the system works, not how any real branch behaves.
        </p>
      )}
      <label className="block text-sm text-gray-700 dark:text-slate-300">
        Branch
        <select value={branch.id} onChange={(ev) => setId(ev.target.value)} className="mt-1 block w-full border rounded-md p-2">
          {data.branches.map((b) => <option key={b.id} value={b.id}>{NAMES[b.id] ?? b.id}</option>)}
        </select>
      </label>

      <Card title="Expected customers, next 14 open days"
        note={`Made from records up to ${data.generatedFrom}. The shaded area is the 80% range.`}>
        <div style={{ height: 280 }}>
          <Line options={base} data={{
            labels: branch.forecast.map((d) => short(d.date)),
            datasets: [
              { label: 'Low', data: branch.forecast.map((d) => d.low), borderWidth: 0, pointRadius: 0 },
              { label: 'High', data: branch.forecast.map((d) => d.high), borderWidth: 0, pointRadius: 0, fill: '-1', backgroundColor: BAND },
              { label: 'Expected', data: branch.forecast.map((d) => d.expected), borderColor: BLUE, backgroundColor: BLUE, borderWidth: 2, pointRadius: 4 },
            ],
          }} />
        </div>
        <Table head={['Day', 'Expected', 'Range', 'Tellers needed']}
          rows={branch.forecast.map((d) => [short(d.date), d.expected, `${d.low}–${d.high}`, `${tellers(d.expected)} (up to ${tellers(d.high)})`])} />
        <button className="text-sm text-blue-700 dark:text-blue-300" onClick={() => downloadCsv(`forecast-${branch.id}.csv`, [
          ['date', 'expected', 'low', 'high', 'data'],
          ...branch.forecast.map((d) => [d.date, d.expected, d.low, d.high, data.source]),
        ])}>
          Download forecast (CSV)
        </button>
      </Card>

      <Card title="Capacity scenario" note="Tellers needed = customers × minutes each ÷ (opening minutes × target busy share). A planning calculator, not a validated staffing model.">
        <div className="flex flex-wrap gap-4 text-sm">
          <label>Minutes per customer{' '}
            <input type="number" min={1} max={60} value={service} onChange={(ev) => setMinutes(Number(ev.target.value))}
              className="w-20 border rounded-md p-1" />
          </label>
          <label>Target busy %{' '}
            <input type="number" min={10} max={100} value={busy} onChange={(ev) => setBusy(Number(ev.target.value))}
              className="w-20 border rounded-md p-1" />
          </label>
        </div>
      </Card>

      <Card title="Recent daily traffic" note="Last 90 open days with a record.">
        <div style={{ height: 220 }}>
          <Line options={base} data={{
            labels: branch.history.map((d) => short(d.date)),
            datasets: [{ label: 'Arrivals', data: branch.history.map((d) => d.arrivals), borderColor: BLUE, borderWidth: 2, pointRadius: 0 }],
          }} />
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Average by weekday">
          <div style={{ height: 200 }}>
            <Bar options={base} data={{
              labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
              datasets: [{ label: 'Customers', data: branch.weekdayAverage, backgroundColor: BLUE, borderRadius: 4 }],
            }} />
          </div>
        </Card>
        <Card title="Average by month">
          <div style={{ height: 200 }}>
            <Bar options={base} data={{
              labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
              datasets: [{ label: 'Customers', data: branch.monthAverage, backgroundColor: BLUE, borderRadius: 4 }],
            }} />
          </div>
        </Card>
      </div>

      <Card title="Model performance"
        note={`Chosen: ${e.model} (${e.outcome}). MAE is the average miss in customers; WAPE is that miss as a share of all customers.`}>
        <p className="text-sm text-gray-900 dark:text-white">
          Final test from {e.testFrom}: MAE <strong>{e.test.mae.toFixed(1)}</strong> ({(e.test.wape * 100).toFixed(1)}% WAPE),
          against {e.baselineTest.mae.toFixed(1)} for {e.baseline.toLowerCase()}. The 80% range held {Math.round(e.coverage * 100)}% of days.
        </p>
        <Table head={['Method (validation)', 'MAE', 'WAPE']}
          rows={Object.entries(e.validation).map(([name, s]) => [name, s.mae.toFixed(1), `${(s.wape * 100).toFixed(1)}%`])} />
        <Table head={['Open days ahead', ...e.maeByHorizon.map((_, i) => String(i + 1))]}
          rows={[['Final test MAE', ...e.maeByHorizon]]} />
      </Card>

      <Card title="Data quality">
        <Table head={['Rows', 'From', 'To', 'Missing open days', 'Closed-day rows', 'Unusual days']}
          rows={[[quality.rows, quality.first, quality.last, quality.missingOpenDays, quality.rowsOnClosedDays, quality.unusualDays]]} />
      </Card>

      <p className="text-sm text-gray-500 dark:text-slate-400">
        Not shown because synthetic records cannot support them: branch ranking, anomaly alerts and predicted waiting
        times. Live queue waits are estimated on the queue pages from who is in line.
      </p>
    </div>
  );
};

export default ForecastView;
