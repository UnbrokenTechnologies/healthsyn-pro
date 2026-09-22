/**
 * Minimal IndexedDB wrapper for the offline transaction queue and cached
 * reference data. All IndexedDB access in the app goes through this module —
 * UI components never talk to IndexedDB directly.
 */

export type SyncStatus = "pending" | "syncing" | "synced" | "failed" | "conflict";

export type SyncEntity =
  | "patients"
  | "bookings"
  | "invoices"
  | "payments"
  | "report_delivery_logs";

/** Sync order respects table dependencies. */
export const SYNC_ORDER: SyncEntity[] = [
  "patients",
  "bookings",
  "invoices",
  "payments",
  "report_delivery_logs",
];

export interface QueueRecord {
  local_uuid: string;
  entity: SyncEntity;
  payload: Record<string, unknown>;
  label: string;
  created_at_local: string;
  created_by: string | null;
  device_id: string;
  branch_id: string | null;
  counter_id: string | null;
  sync_status: SyncStatus;
  attempts: number;
  error: string | null;
  server_id: string | null;
}

export interface CacheRecord {
  key: string;
  value: unknown;
  updated_at: string;
}

const DB_NAME = "medicore-offline";
const DB_VERSION = 1;
const QUEUE = "sync_queue";
const CACHE = "cache";

function isBrowser() {
  return typeof window !== "undefined" && typeof indexedDB !== "undefined";
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(QUEUE)) {
        const store = db.createObjectStore(QUEUE, { keyPath: "local_uuid" });
        store.createIndex("sync_status", "sync_status");
        store.createIndex("entity", "entity");
      }
      if (!db.objectStoreNames.contains(CACHE)) {
        db.createObjectStore(CACHE, { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const req = fn(t.objectStore(store));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

export function getDeviceId(): string {
  if (!isBrowser()) return "server";
  const key = "medicore.device_id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(key, id);
  }
  return id;
}

export const OfflineDataService = {
  available: isBrowser,

  async saveLocal(record: Omit<QueueRecord, "sync_status" | "attempts" | "error" | "server_id">) {
    if (!isBrowser()) return;
    const full: QueueRecord = { ...record, sync_status: "pending", attempts: 0, error: null, server_id: null };
    await tx(QUEUE, "readwrite", (s) => s.put(full));
    window.dispatchEvent(new CustomEvent("offline-queue-changed"));
    return full;
  },

  async updateLocal(local_uuid: string, patch: Partial<QueueRecord>) {
    if (!isBrowser()) return;
    const existing = await tx<QueueRecord | undefined>(QUEUE, "readonly", (s) => s.get(local_uuid));
    if (!existing) return;
    await tx(QUEUE, "readwrite", (s) => s.put({ ...existing, ...patch }));
    window.dispatchEvent(new CustomEvent("offline-queue-changed"));
  },

  async all(): Promise<QueueRecord[]> {
    if (!isBrowser()) return [];
    const rows = await tx<QueueRecord[]>(QUEUE, "readonly", (s) => s.getAll());
    return rows.sort((a, b) => a.created_at_local.localeCompare(b.created_at_local));
  },

  async getPendingSync(): Promise<QueueRecord[]> {
    const rows = await this.all();
    return rows.filter((r) => r.sync_status === "pending" || r.sync_status === "failed");
  },

  async markSynced(local_uuid: string, server_id: string | null) {
    await this.updateLocal(local_uuid, { sync_status: "synced", server_id, error: null });
  },

  async markFailed(local_uuid: string, error: string, attempts: number) {
    await this.updateLocal(local_uuid, { sync_status: "failed", error, attempts });
  },

  async resolveConflict(local_uuid: string, resolution: "server" | "local") {
    if (resolution === "server") {
      await this.updateLocal(local_uuid, { sync_status: "synced", error: "Resolved: server version kept" });
    } else {
      await this.updateLocal(local_uuid, { sync_status: "pending", error: null });
    }
  },

  async clearSynced() {
    if (!isBrowser()) return;
    const rows = await this.all();
    const db = await openDb();
    const t = db.transaction(QUEUE, "readwrite");
    rows.filter((r) => r.sync_status === "synced").forEach((r) => t.objectStore(QUEUE).delete(r.local_uuid));
    window.dispatchEvent(new CustomEvent("offline-queue-changed"));
  },

  async cacheSet(key: string, value: unknown) {
    if (!isBrowser()) return;
    await tx(CACHE, "readwrite", (s) => s.put({ key, value, updated_at: new Date().toISOString() }));
  },

  async cacheGet<T>(key: string): Promise<T | null> {
    if (!isBrowser()) return null;
    const rec = await tx<CacheRecord | undefined>(CACHE, "readonly", (s) => s.get(key));
    return (rec?.value as T) ?? null;
  },
};
