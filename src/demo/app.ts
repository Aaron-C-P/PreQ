export interface FirebaseApp { name: string }
export const initializeApp = (config: object, name = '[DEFAULT]'): FirebaseApp => ({ name, ...config });
export const deleteApp = async (): Promise<void> => {};
