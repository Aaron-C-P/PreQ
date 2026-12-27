import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/firebase';
import { UserRegistration } from '../types/auth';

export type Role = 'user' | 'admin' | 'cso';

export const authService = {
  async register({ email, password, firstName, lastName, phoneNumber }: UserRegistration) {
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    const timestamp = new Date().toISOString();
    await setDoc(doc(db, 'users', user.uid), {
      email, firstName, lastName, phoneNumber, role: 'user', createdAt: timestamp, updatedAt: timestamp,
    });
  },

  async login(email: string, password: string) {
    await signInWithEmailAndPassword(auth, email, password);
  },

  async logout() {
    await signOut(auth);
  },

  /** Staff roles come from collections only an admin can write, never from the user's own profile. */
  async getRole(uid: string): Promise<Role> {
    if ((await getDoc(doc(db, 'adminUsers', uid))).exists()) return 'admin';
    if ((await getDoc(doc(db, 'csoUsers', uid))).exists()) return 'cso';
    return 'user';
  },
};

export const homeFor = (role: Role) => (role === 'admin' ? '/admin' : role === 'cso' ? '/cso' : '/dashboard');
