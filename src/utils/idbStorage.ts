import { openDB, DBSchema, IDBPDatabase } from 'idb';

interface PageTurnDB extends DBSchema {
  pdfs: {
    key: string;
    value: ArrayBuffer;
  };
}

let dbPromise: Promise<IDBPDatabase<PageTurnDB>> | null = null;

const getDB = () => {
  if (!dbPromise) {
    dbPromise = openDB<PageTurnDB>('pageturn-db', 1, {
      upgrade(db) {
        db.createObjectStore('pdfs');
      },
    });
  }
  return dbPromise;
};

export async function storePDF(key: string, data: ArrayBuffer): Promise<void> {
  try {
    const db = await getDB();
    await db.put('pdfs', data, key);
  } catch (error) {
    console.error('Error storing PDF in IndexedDB:', error);
  }
}

export async function getPDF(key: string): Promise<ArrayBuffer | undefined> {
  try {
    const db = await getDB();
    return await db.get('pdfs', key);
  } catch (error) {
    console.error('Error getting PDF from IndexedDB:', error);
    return undefined;
  }
}
