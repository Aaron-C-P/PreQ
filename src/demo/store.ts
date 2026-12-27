// Demo mode only (`npm run demo`): a stand-in for Firebase kept in this browser's localStorage.
// It enforces no security rules and must never hold real data.
export interface Account { uid: string; email: string; password: string }
export interface DemoData {
  accounts: Account[];
  collections: Record<string, Record<string, Record<string, unknown>>>;
}

const KEY = 'preque-demo-data';
export const DEMO_PASSWORD = 'demo1234';
export const DEMO_ACCOUNTS = [
  { uid: 'demo-admin', email: 'admin@demo.test', role: 'admin', collection: 'adminUsers' },
  { uid: 'demo-officer', email: 'officer@demo.test', role: 'cso', collection: 'csoUsers' },
  { uid: 'demo-customer', email: 'customer@demo.test', role: 'user', collection: null },
];

function seed(): DemoData {
  const data: DemoData = { accounts: [], collections: { users: {}, adminUsers: {}, csoUsers: {} } };
  const createdAt = new Date().toISOString();
  for (const { uid, email, role, collection } of DEMO_ACCOUNTS) {
    data.accounts.push({ uid, email, password: DEMO_PASSWORD });
    data.collections.users[uid] = { email, role, createdAt, firstName: 'Demo', lastName: role, phoneNumber: '' };
    if (collection) data.collections[collection][uid] = { email, role, createdAt };
  }
  return data;
}

export function read(): DemoData {
  const raw = localStorage.getItem(KEY);
  return raw ? (JSON.parse(raw) as DemoData) : seed();
}

export function write<T>(change: (data: DemoData) => T): T {
  const data = read();
  const result = change(data);
  localStorage.setItem(KEY, JSON.stringify(data));
  return result;
}
