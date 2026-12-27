import { addDoc, collection, doc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { db } from '../firebase/firebase';
import { Notification } from '../types/dashboard';

export const notificationService = {
  async getNotifications(userId: string): Promise<Notification[]> {
    const snapshot = await getDocs(query(collection(db, 'notifications'), where('userId', '==', userId)));
    return snapshot.docs
      .map((d) => ({ id: d.id, ...d.data() }) as Notification)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  },

  async markAsRead(notificationId: string): Promise<void> {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  },

  async createNotification(notification: Omit<Notification, 'id'>): Promise<void> {
    await addDoc(collection(db, 'notifications'), notification);
  },
};
