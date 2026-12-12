/**
 * Object storage for generated artwork. The PRD calls for S3-compatible
 * storage; this local-first build uses IndexedDB so campaigns work without a
 * backend. The store is deliberately behind this interface so it can be
 * swapped for object storage later.
 */

const DB_NAME = "literal-storyboard-assets";
const STORE_NAME = "assets";
const memory = new Map<string, string>();

interface StoredAsset {
  key: string;
  dataUrl: string;
  createdAt: string;
}

let dbPromise: Promise<IDBDatabase | null> | undefined;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: "key" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

export async function putAssetData(key: string, dataUrl: string): Promise<void> {
  memory.set(key, dataUrl);
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put({
        key,
        dataUrl,
        createdAt: new Date().toISOString(),
      } satisfies StoredAsset);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getAssetData(key: string): Promise<string | null> {
  const cached = memory.get(key);
  if (cached) return cached;
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const request = tx.objectStore(STORE_NAME).get(key);
      request.onsuccess = () => {
        const value = request.result as StoredAsset | undefined;
        if (value?.dataUrl) {
          memory.set(key, value.dataUrl);
          resolve(value.dataUrl);
        } else {
          resolve(null);
        }
      };
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function deleteAssetData(key: string): Promise<void> {
  memory.delete(key);
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function estimateAssetStorage(): Promise<{ count: number; characters: number }> {
  const db = await openDb();
  if (!db) {
    let characters = 0;
    for (const value of memory.values()) characters += value.length;
    return { count: memory.size, characters };
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const request = tx.objectStore(STORE_NAME).getAll();
      request.onsuccess = () => {
        const assets = request.result as StoredAsset[];
        resolve({
          count: assets.length,
          characters: assets.reduce((sum, asset) => sum + asset.dataUrl.length, 0),
        });
      };
      request.onerror = () => resolve({ count: 0, characters: 0 });
    } catch {
      resolve({ count: 0, characters: 0 });
    }
  });
}