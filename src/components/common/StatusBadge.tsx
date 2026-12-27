import React from 'react';
import { TaxApplication } from '../../types/application';

const COLOURS: Record<TaxApplication['status'], string> = {
  pending: 'bg-yellow-100 dark:bg-yellow-950 text-yellow-800 dark:text-yellow-300',
  under_review: 'bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200',
  approved: 'bg-green-100 dark:bg-green-950 text-green-800 dark:text-green-300',
  rejected: 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300',
};

const StatusBadge: React.FC<{ status: TaxApplication['status'] }> = ({ status }) => (
  <span className={`px-3 py-1 rounded-full text-xs font-medium uppercase ${COLOURS[status]}`}>
    {status.replace('_', ' ')}
  </span>
);

export default StatusBadge;
