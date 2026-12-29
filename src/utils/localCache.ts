const DB_NAME = 'aksara_osis_cache_v1';
const STORE_NAME = 'nodes';
const VERSIONS_KEY = 'aksara_rtdb_versions_v1';

const memoryCache = new Map<string, unknown>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

function openCacheDB(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

export async function readCachedNode<T = unknown>(key: string): Promise<{ found: boolean; value: T | undefined }> {
  if (memoryCache.has(key)) {
    return { found: true, value: memoryCache.get(key) as T };
  }
  const db = await openCacheDB();
  if (!db) return { found: false, value: undefined };

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => {
        if (req.result === undefined) {
          resolve({ found: false, value: undefined });
        } else {
          memoryCache.set(key, req.result);
          resolve({ found: true, value: req.result as T });
        }
      };
      req.onerror = () => resolve({ found: false, value: undefined });
    } catch {
      resolve({ found: false, value: undefined });
    }
  });
}

export async function writeCachedNode(key: string, value: unknown): Promise<void> {
  memoryCache.set(key, value);
  const db = await openCacheDB();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value === undefined ? null : value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function readCachedVersions(): Record<string, number> {
  try {
    const raw = localStorage.getItem(VERSIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    const clean: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'number' && Number.isFinite(v)) clean[k] = v;
    }
    return clean;
  } catch {
    return {};
  }
}

export function writeCachedVersions(versions: Record<string, number>): void {
  try {
    localStorage.setItem(VERSIONS_KEY, JSON.stringify(versions));
  } catch {
    // ignore storage errors
  }
}

export function updateCachedVersion(key: string, version: number): void {
  const cur = readCachedVersions();
  cur[key] = version;
  writeCachedVersions(cur);
}
