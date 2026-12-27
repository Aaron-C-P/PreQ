import React from 'react';
import { TaxApplication } from '../../types/application';

const COLOURS: Record<TaxApplication['status'], string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  under_review: 'bg-blue-100 text-blue-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
};

const StatusBadge: React.FC<{ status: TaxApplication['status'] }> = ({ status }) => (
  <span className={`px-3 py-1 rounded-full text-xs font-medium uppercase ${COLOURS[status]}`}>
    {status.replace('_', ' ')}
  </span>
);

export default StatusBadge;
