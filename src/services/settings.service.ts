import {
  deleteUser, EmailAuthProvider, reauthenticateWithCredential, updatePassword, verifyBeforeUpdateEmail,
} from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs, query, where } from 'firebase/firestore';
import { auth, db } from '../firebase/firebase';

/** Firebase requires a fresh password check before sensitive account changes. */
async function confirmPassword(password: string) {
  const user = auth.currentUser;
  if (!user?.email) throw new Error('No user logged in');
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  return user;
}

export const settingsService = {
  async updatePassword(currentPassword: string, newPassword: string): Promise<void> {
    await updatePassword(await confirmPassword(currentPassword), newPassword);
  },

  async updateEmail(newEmail: string, password: string): Promise<void> {
    await verifyBeforeUpdateEmail(await confirmPassword(password), newEmail);
  },

  async deleteAccount(password: string): Promise<void> {
    const user = await confirmPassword(password);
    for (const name of ['applications', 'notifications']) {
      const owned = await getDocs(query(collection(db, name), where('userId', '==', user.uid)));
      await Promise.all(owned.docs.map((d) => deleteDoc(doc(db, name, d.id))));
    }
    await deleteDoc(doc(db, 'users', user.uid));
    await deleteUser(user);
  },
};
