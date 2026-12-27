import { createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'firebase/auth';
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { auth, createSecondaryAuth, db } from '../firebase/firebase';
import { User } from '../types/admin';

const STAFF_COLLECTIONS = { admin: 'adminUsers', cso: 'csoUsers' } as const;

async function setRoleDocument(userId: string, email: string, role: User['role']) {
  for (const [name, collectionName] of Object.entries(STAFF_COLLECTIONS)) {
    const ref = doc(db, collectionName, userId);
    if (name === role) await setDoc(ref, { email, role, createdAt: new Date().toISOString() });
    else await deleteDoc(ref);
  }
}

export const userManagementService = {
  async getAllUsers(): Promise<User[]> {
    const snapshot = await getDocs(collection(db, 'users'));
    return snapshot.docs.map((d) => ({ ...d.data(), id: d.id }) as User);
  },

  async createUser({ email, role }: Pick<User, 'email' | 'role'>): Promise<void> {
    const secondary = createSecondaryAuth();
    try {
      // Random and never shown: the new user sets their own through the emailed link.
      const password = `${crypto.randomUUID()}Aa1!`;
      const { user } = await createUserWithEmailAndPassword(secondary.auth, email, password);
      await setDoc(doc(db, 'users', user.uid), { email, role, createdAt: new Date().toISOString() });
      await setRoleDocument(user.uid, email, role);
      await sendPasswordResetEmail(auth, email);
    } finally {
      await signOut(secondary.auth);
      await secondary.dispose();
    }
  },

  async updateUserRole(userId: string, role: User['role']): Promise<void> {
    if (userId === auth.currentUser?.uid) throw new Error('You cannot change your own role');
    const profile = await getDoc(doc(db, 'users', userId));
    if (!profile.exists()) throw new Error('User not found');
    await updateDoc(doc(db, 'users', userId), { role, updatedAt: new Date().toISOString() });
    await setRoleDocument(userId, String(profile.data().email), role);
  },
};
