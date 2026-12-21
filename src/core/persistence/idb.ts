/**
 * IndexedDB access with no dependencies and no schema surprises.
 *
 * Two stores: `projects` keeps the serialised project text keyed by id, and `meta` keeps the id
 * of the project that was open last. Everything is async and every failure is thrown as a code,
 * so the UI decides the wording.
 */
const DB_NAME = 'banan-studio';
const DB_VERSION = 1;
const PROJECTS = 'projects';
const META = 'meta';

export interface StoredProject {
  id: string;
  name: string;
  /** The exact text of the project file, so a saved project and an exported one are identical. */
  text: string;
  updatedAt: number;
}

export interface ProjectSummary {
  id: string;
  name: string;
  updatedAt: number;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('indexeddb-unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PROJECTS))
        db.createObjectStore(PROJECTS, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(META)) db.createObjectStore(META);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('indexeddb-open-failed'));
    request.onblocked = () => reject(new Error('indexeddb-blocked'));
  });
  return dbPromise;
}

function run<T>(
  store: string,
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(store, mode);
        const request = work(transaction.objectStore(store));
        request.onsuccess = () => resolve(request.result as T);
        request.onerror = () => reject(request.error ?? new Error('indexeddb-request-failed'));
      }),
  );
}

export async function putProject(project: StoredProject): Promise<void> {
  await run<IDBValidKey>(PROJECTS, 'readwrite', (store) => store.put(project));
}

export async function getProject(id: string): Promise<StoredProject | undefined> {
  return run<StoredProject | undefined>(PROJECTS, 'readonly', (store) => store.get(id));
}

export async function deleteProject(id: string): Promise<void> {
  await run<undefined>(PROJECTS, 'readwrite', (store) => store.delete(id));
}

/** Summaries only: the project text never leaves the database for a list. */
export async function listProjects(): Promise<ProjectSummary[]> {
  const all = await run<StoredProject[]>(PROJECTS, 'readonly', (store) => store.getAll());
  return all
    .map(({ id, name, updatedAt }) => ({ id, name, updatedAt }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getLastProjectId(): Promise<string | null> {
  const value = await run<string | undefined>(META, 'readonly', (store) =>
    store.get('lastProjectId'),
  );
  return value ?? null;
}

export async function setLastProjectId(id: string): Promise<void> {
  await run<IDBValidKey>(META, 'readwrite', (store) => store.put(id, 'lastProjectId'));
}
