import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { CloudOff, RefreshCw } from "lucide-react";
import { PageHeader, MetricCard } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { useSyncState } from "@/hooks/useSyncState";
import { OfflineDataService, getDeviceId } from "@/lib/offline/db";
import { SyncManager } from "@/lib/offline/sync";
import { dt } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/sync-center")({
  head: () => ({
    meta: [
      { title: "Sync Center — MediCore" },
      { name: "description", content: "Offline queue, sync status and conflict resolution for this device." },
      { property: "og:title", content: "Sync Center — MediCore" },
      { property: "og:description", content: "See what is waiting to upload and retry failed records." },
    ],
  }),
  component: SyncCenter,
});

function SyncCenter() {
  const state = useSyncState();

  const queue = useQuery({
    queryKey: ["sync-queue", state.pending, state.failed, state.syncing],
    queryFn: () => OfflineDataService.all(),
    refetchInterval: 5000,
  });

  const rows = queue.data ?? [];

  return (
    <>
      <PageHeader
        title="Sync center"
        description={`Device ${getDeviceId().slice(0, 8)} · ${state.online ? "online" : "working offline"}`}
        actions={
          <Button
            disabled={!state.online || state.syncing}
            onClick={async () => {
              await SyncManager.sync();
              toast.success("Sync finished");
              void queue.refetch();
            }}
          >
            <RefreshCw className={`mr-1.5 h-4 w-4 ${state.syncing ? "animate-spin" : ""}`} /> Sync now
          </Button>
        }
      />

      <section className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Connection" value={state.online ? "Online" : "Offline"} tone={state.online ? "success" : "warning"} />
        <MetricCard label="Waiting to upload" value={String(state.pending)} tone={state.pending > 0 ? "warning" : "default"} />
        <MetricCard label="Failed" value={String(state.failed)} tone={state.failed > 0 ? "danger" : "default"} />
        <MetricCard label="Last sync" value={state.lastSyncAt ? dt(state.lastSyncAt) : "Never"} />
      </section>

      {state.lastError ? (
        <p className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{state.lastError}</p>
      ) : null}

      {rows.length === 0 ? (
        <EmptyState
          title="Everything is in sync"
          description="Records created while offline appear here until they reach the server."
          icon={<CloudOff className="h-5 w-5" />}
        />
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {rows.map((r) => (
            <li key={r.local_uuid} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <span>
                {r.label}
                <span className="block text-xs text-muted-foreground">
                  {r.entity} · queued {dt(r.created_at_local)}
                  {r.error ? ` · ${r.error}` : ""}
                </span>
              </span>
              <span className="flex items-center gap-2">
                <StatusBadge status={r.sync_status} />
                {r.sync_status === "failed" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await OfflineDataService.updateLocal(r.local_uuid, { sync_status: "pending", error: null });
                      await SyncManager.sync();
                      void queue.refetch();
                    }}
                  >
                    Retry
                  </Button>
                ) : null}
                {r.sync_status === "conflict" ? (
                  <>
                    <Button size="sm" variant="outline" onClick={async () => {
                      await OfflineDataService.resolveConflict(r.local_uuid, "server");
                      void queue.refetch();
                    }}>
                      Keep server
                    </Button>
                    <Button size="sm" onClick={async () => {
                      await OfflineDataService.resolveConflict(r.local_uuid, "local");
                      await SyncManager.sync();
                      void queue.refetch();
                    }}>
                      Keep mine
                    </Button>
                  </>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
