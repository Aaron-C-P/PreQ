import type { FirebaseApp } from './app';
import { read, write } from './store';

export interface User { uid: string; email: string | null }
type Listener = (user: User | null) => void;
export interface Auth { currentUser: User | null; listeners: Set<Listener>; persist: boolean }

const SESSION = 'preque-demo-session';
const instances = new Map<string, Auth>();

export function getAuth(app: FirebaseApp): Auth {
  let auth = instances.get(app.name);
  if (!auth) {
    const persist = app.name === '[DEFAULT]';
    const saved = persist ? sessionStorage.getItem(SESSION) : null;
    auth = { currentUser: saved ? (JSON.parse(saved) as User) : null, listeners: new Set(), persist };
    instances.set(app.name, auth);
  }
  return auth;
}

function setUser(auth: Auth, user: User | null): void {
  auth.currentUser = user;
  if (auth.persist) {
    if (user) sessionStorage.setItem(SESSION, JSON.stringify(user));
    else sessionStorage.removeItem(SESSION);
  }
  auth.listeners.forEach((listen) => listen(user));
}

export function onAuthStateChanged(auth: Auth, listener: Listener): () => void {
  auth.listeners.add(listener);
  queueMicrotask(() => listener(auth.currentUser));
  return () => auth.listeners.delete(listener);
}

export async function signInWithEmailAndPassword(auth: Auth, email: string, password: string) {
  const account = read().accounts.find((a) => a.email === email.toLowerCase() && a.password === password);
  if (!account) throw new Error('Wrong email or password');
  const user = { uid: account.uid, email: account.email };
  setUser(auth, user);
  return { user };
}

export async function createUserWithEmailAndPassword(auth: Auth, email: string, password: string) {
  if (password.length < 6) throw new Error('Password must be at least 6 characters');
  const user = write((data) => {
    const address = email.toLowerCase();
    if (data.accounts.some((a) => a.email === address)) throw new Error('That email is already registered');
    const uid = crypto.randomUUID();
    data.accounts.push({ uid, email: address, password });
    return { uid, email: address };
  });
  setUser(auth, user);
  return { user };
}

export const signOut = async (auth: Auth) => setUser(auth, null);
// Demo mode sends no email.
export const sendPasswordResetEmail = async () => {};

export const EmailAuthProvider = { credential: (email: string, password: string) => ({ email, password }) };

export async function reauthenticateWithCredential(user: User, credential: { email: string; password: string }) {
  const ok = read().accounts.some((a) => a.uid === user.uid && a.password === credential.password);
  if (!ok) throw new Error('Current password is wrong');
}

export async function updatePassword(user: User, password: string) {
  if (password.length < 6) throw new Error('Password must be at least 6 characters');
  write((data) => { data.accounts.find((a) => a.uid === user.uid)!.password = password; });
}

export async function verifyBeforeUpdateEmail(user: User, email: string) {
  write((data) => { data.accounts.find((a) => a.uid === user.uid)!.email = email.toLowerCase(); });
}

export async function deleteUser(user: User) {
  write((data) => { data.accounts = data.accounts.filter((a) => a.uid !== user.uid); });
  setUser(getAuth({ name: '[DEFAULT]' }), null);
}
