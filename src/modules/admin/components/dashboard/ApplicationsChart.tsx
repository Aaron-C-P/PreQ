import React from 'react';
import { BarElement, CategoryScale, Chart as ChartJS, LinearScale, Tooltip } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { TaxApplication } from '../../../../types/application';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

const STATUSES: TaxApplication['status'][] = ['pending', 'under_review', 'approved', 'rejected'];
const options = {
  responsive: true,
  maintainAspectRatio: false,
  scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
};

const ApplicationsChart: React.FC<{ applications: TaxApplication[] }> = ({ applications }) => (
  <div style={{ height: '300px' }}>
    <Bar options={options} data={{
      labels: ['Pending', 'Under review', 'Approved', 'Rejected'],
      datasets: [{
        label: 'Applications',
        data: STATUSES.map((s) => applications.filter((a) => a.status === s).length),
        backgroundColor: '#3b82f6',
      }],
    }} />
  </div>
);

export default ApplicationsChart;
