import { supabase } from "@/integrations/supabase/client";
import { OfflineDataService, SYNC_ORDER, type QueueRecord, type SyncEntity } from "./db";

type Listener = (state: SyncState) => void;

export interface SyncState {
  online: boolean;
  syncing: boolean;
  pending: number;
  failed: number;
  lastSyncAt: string | null;
  lastError: string | null;
}

/**
 * Centralised sync manager. Keeps IndexedDB queue logic out of UI components.
 * Records are pushed in dependency order and local UUIDs are mapped to server
 * ids so dependent records can be rewritten before they are pushed.
 */
class SyncManagerImpl {
  private listeners = new Set<Listener>();
  private state: SyncState = {
    online: typeof navigator === "undefined" ? true : navigator.onLine,
    syncing: false,
    pending: 0,
    failed: 0,
    lastSyncAt: null,
    lastError: null,
  };
  private idMap = new Map<string, string>();
  private started = false;

  start() {
    if (this.started || typeof window === "undefined") return;
    this.started = true;
    window.addEventListener("online", () => {
      this.set({ online: true });
      void this.sync();
    });
    window.addEventListener("offline", () => this.set({ online: false }));
    window.addEventListener("offline-queue-changed", () => void this.refreshCounts());
    void this.refreshCounts();
    if (this.state.online) void this.sync();
  }

  subscribe(l: Listener) {
    this.listeners.add(l);
    l(this.state);
    return () => this.listeners.delete(l);
  }

  getState() {
    return this.state;
  }

  private set(patch: Partial<SyncState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l(this.state));
  }

  async refreshCounts() {
    const rows = await OfflineDataService.all();
    this.set({
      pending: rows.filter((r) => r.sync_status === "pending" || r.sync_status === "syncing").length,
      failed: rows.filter((r) => r.sync_status === "failed" || r.sync_status === "conflict").length,
    });
  }

  private remap(entity: SyncEntity, payload: Record<string, unknown>) {
    const out = { ...payload };
    for (const key of ["patient_id", "booking_id", "invoice_id", "report_id"]) {
      const v = out[key];
      if (typeof v === "string" && this.idMap.has(v)) out[key] = this.idMap.get(v);
    }
    if (entity !== "patients") delete out["__label"];
    return out;
  }

  /** Push all pending records. Returns number synced. */
  async sync(): Promise<number> {
    if (this.state.syncing || typeof navigator === "undefined" || !navigator.onLine) return 0;
    const pending = await OfflineDataService.getPendingSync();
    if (pending.length === 0) {
      await this.refreshCounts();
      return 0;
    }
    this.set({ syncing: true, lastError: null });
    let synced = 0;

    try {
      for (const entity of SYNC_ORDER) {
        const batch = pending.filter((r) => r.entity === entity);
        for (const rec of batch) {
          const ok = await this.push(rec);
          if (ok) synced += 1;
        }
      }
      this.set({ lastSyncAt: new Date().toISOString() });
    } catch (err) {
      this.set({ lastError: err instanceof Error ? err.message : "Sync failed" });
    } finally {
      this.set({ syncing: false });
      await this.refreshCounts();
    }
    return synced;
  }

  private async push(rec: QueueRecord): Promise<boolean> {
    await OfflineDataService.updateLocal(rec.local_uuid, { sync_status: "syncing" });
    const payload = this.remap(rec.entity, rec.payload);
    // local_uuid is the idempotency key — a unique constraint on the server
    // prevents duplicate rows if the same record is pushed twice.
    const { data, error } = await supabase
      .from(rec.entity)
      .upsert({ ...payload, local_uuid: rec.local_uuid } as never, { onConflict: "local_uuid" })
      .select("id")
      .maybeSingle();

    if (error) {
      const conflict = error.code === "23505";
      await OfflineDataService.updateLocal(rec.local_uuid, {
        sync_status: conflict ? "conflict" : "failed",
        error: error.message,
        attempts: rec.attempts + 1,
      });
      void supabase.from("sync_logs").insert({
        device_id: rec.device_id,
        branch_id: rec.branch_id,
        entity: rec.entity,
        local_uuid: rec.local_uuid,
        status: "failed",
        error: error.message,
      });
      return false;
    }

    const serverId = (data as { id?: string } | null)?.id ?? null;
    if (serverId) this.idMap.set(rec.local_uuid, serverId);
    await OfflineDataService.markSynced(rec.local_uuid, serverId);
    void supabase.from("sync_logs").insert({
      device_id: rec.device_id,
      branch_id: rec.branch_id,
      entity: rec.entity,
      local_uuid: rec.local_uuid,
      record_id: serverId,
      status: "synced",
    });
    return true;
  }
}

export const SyncManager = new SyncManagerImpl();
