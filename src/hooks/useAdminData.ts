import { useEffect, useState } from 'react';
import { api, BranchSummary } from '../prequeue/api';
import { applicationService } from '../services/application.service';
import { userManagementService } from '../services/userManagement.service';
import { TaxApplication } from '../types/application';

export interface AdminData { applications: TaxApplication[]; userCount: number; inLine: number | null }

export const useAdminData = () => {
  const [data, setData] = useState<AdminData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [applications, users, branches] = await Promise.all([
          applicationService.getAllApplications(),
          userManagementService.getAllUsers(),
          // The queue server is separate; the page still works if it is down.
          api<BranchSummary[]>('/branches').catch(() => null),
        ]);
        const inLine = branches?.reduce((sum, b) => sum + b.estimate.aheadTotal, 0) ?? null;
        setData({ applications, userCount: users.length, inLine });
      } catch (err) {
        setError((err as Error).message);
      }
    };
    load();
  }, []);

  return { data, error };
};
