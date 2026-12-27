import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/firebase';

export const adminAuthService = {
  async isAdminUser(uid: string): Promise<boolean> {
    try {
      const adminDocRef = doc(db, 'adminUsers', uid);
      const adminDoc = await getDoc(adminDocRef);
      return adminDoc.exists();
    } catch (error) {
      console.error('Error checking admin status:', error);
      return false;
    }
  }
};