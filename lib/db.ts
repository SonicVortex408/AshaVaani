'use client';
import type { Visit } from './types';
import { seedVisits } from './seed';
import { store } from './store';

// Used when IndexedDB is blocked, so the app still works for the session.
let memory: Map<string, Visit> | null = null;
function mem() {
  if (!memory) memory = new Map(seedVisits().map((v) => [v.id, v]));
  return memory;
}

const DB = 'ashavaani';
const STORE = 'visits';
let dbp: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no indexedDB'));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const s = t.objectStore(STORE);
        const r = fn(s);
        t.oncomplete = () => resolve(r ? (r.result as T) : (undefined as T));
        t.onerror = () => reject(t.error);
      }),
  );
}

export async function allVisits(): Promise<Visit[]> {
  try {
    return await idbAll();
  } catch {
    return Array.from(mem().values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

async function idbAll(): Promise<Visit[]> {
  let v = await tx<Visit[]>('readonly', (s) => s.getAll());
  if (!v.length && !store.get('av_seeded')) {
    store.set('av_seeded', '1');
    const seeds = seedVisits();
    await tx('readwrite', (s) => {
      seeds.forEach((x) => s.put(x));
    });
    v = seeds;
  }
  return v.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function putVisit(v: Visit) {
  if (memory) return void memory.set(v.id, v);
  try {
    await tx('readwrite', (s) => s.put(v));
  } catch {
    mem().set(v.id, v);
  }
}

export async function resetDemo() {
  memory = null;
  await tx('readwrite', (s) => s.clear());
  store.remove('av_seeded');
}

/** Background sync: marks pending visits as synced once online (simulated server). */
export async function syncPending(): Promise<number> {
  if (!navigator.onLine) return 0;
  if (memory) {
    let n = 0;
    memory.forEach((x, id) => { if (!x.synced) { memory!.set(id, { ...x, synced: true }); n++; } });
    return n;
  }
  const v = await tx<Visit[]>('readonly', (s) => s.getAll());
  const pending = v.filter((x) => !x.synced);
  if (!pending.length) return 0;
  await new Promise((r) => setTimeout(r, 1200));
  await tx('readwrite', (s) => {
    pending.forEach((x) => s.put({ ...x, synced: true }));
  });
  return pending.length;
}
