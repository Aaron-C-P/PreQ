import { read, write } from './store';

type Fields = Record<string, unknown>;
export interface DocRef { collection: string; id: string }
export interface Query { collection: string; field?: string; value?: unknown }

export const getFirestore = () => ({});
export const collection = (_db: unknown, name: string): Query => ({ collection: name });
export const doc = (_db: unknown, name: string, id: string): DocRef => ({ collection: name, id });
export const where = (field: string, _op: '==', value: unknown) => ({ field, value });
export const query = (from: Query, filter: { field: string; value: unknown }): Query => ({ ...from, ...filter });

const snapshot = (id: string, fields?: Fields) => ({ id, exists: () => fields !== undefined, data: () => fields as Fields });

export async function getDoc(ref: DocRef) {
  return snapshot(ref.id, read().collections[ref.collection]?.[ref.id]);
}

export async function getDocs(q: Query) {
  const rows = Object.entries(read().collections[q.collection] ?? {});
  const docs = rows
    .filter(([, fields]) => !q.field || fields[q.field] === q.value)
    .map(([id, fields]) => snapshot(id, fields));
  return { docs };
}

export async function setDoc(ref: DocRef, fields: object, options?: { merge: boolean }) {
  write((data) => {
    const rows = (data.collections[ref.collection] ??= {});
    rows[ref.id] = { ...(options?.merge ? rows[ref.id] : {}), ...fields };
  });
}

export async function addDoc(to: Query, fields: object) {
  const ref = { collection: to.collection, id: crypto.randomUUID() };
  await setDoc(ref, fields);
  return ref;
}

export async function updateDoc(ref: DocRef, fields: object) {
  if (!read().collections[ref.collection]?.[ref.id]) throw new Error('Document not found');
  await setDoc(ref, fields, { merge: true });
}

export async function deleteDoc(ref: DocRef) {
  write((data) => { delete data.collections[ref.collection]?.[ref.id]; });
}
