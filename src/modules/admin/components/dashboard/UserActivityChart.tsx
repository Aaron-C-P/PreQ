import React from 'react';
import { CategoryScale, Chart as ChartJS, LinearScale, LineElement, PointElement, Tooltip } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { TaxApplication } from '../../../../types/application';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip);

const DAY_MS = 24 * 60 * 60 * 1000;
const options = {
  responsive: true,
  maintainAspectRatio: false,
  scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
};

const UserActivityChart: React.FC<{ applications: TaxApplication[] }> = ({ applications }) => {
  const days = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * DAY_MS).toDateString());
  return (
    <div style={{ height: '300px' }}>
      <Line options={options} data={{
        labels: days.map((d) => d.slice(0, 10)),
        datasets: [{
          label: 'New applications',
          data: days.map((d) => applications.filter((a) => new Date(a.createdAt).toDateString() === d).length),
          borderColor: '#0d9488',
        }],
      }} />
    </div>
  );
};

export default UserActivityChart;
