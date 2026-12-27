import { addDoc, collection, deleteDoc, doc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { db } from '../firebase/firebase';
import { TaxApplication } from '../types/application';
import { notificationService } from './notification.service';

export type NewApplication = Omit<TaxApplication, 'id' | 'createdAt' | 'updatedAt' | 'status'>;

const newestFirst = (a: TaxApplication, b: TaxApplication) => b.createdAt.localeCompare(a.createdAt);
const toList = (snapshot: { docs: { id: string; data: () => object }[] }) =>
  snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as TaxApplication).sort(newestFirst);

export const applicationService = {
  async createApplication(application: NewApplication): Promise<void> {
    const timestamp = new Date().toISOString();
    await addDoc(collection(db, 'applications'), {
      ...application, status: 'pending', createdAt: timestamp, updatedAt: timestamp,
    });
  },

  async getUserApplications(userId: string): Promise<TaxApplication[]> {
    return toList(await getDocs(query(collection(db, 'applications'), where('userId', '==', userId))));
  },

  async getAllApplications(): Promise<TaxApplication[]> {
    return toList(await getDocs(collection(db, 'applications')));
  },

  /** Staff decision, followed by a notice to the applicant. */
  async setStatus(application: TaxApplication, status: TaxApplication['status']): Promise<void> {
    await updateDoc(doc(db, 'applications', application.id!), { status, updatedAt: new Date().toISOString() });
    await notificationService.createNotification({
      userId: application.userId,
      message: `Your ${application.taxInfo.taxYear} application is now ${status.replace('_', ' ')}.`,
      type: status === 'approved' ? 'success' : status === 'rejected' ? 'error' : 'info',
      timestamp: new Date().toISOString(),
      read: false,
    });
  },

  async remove(id: string): Promise<void> {
    await deleteDoc(doc(db, 'applications', id));
  },
};
