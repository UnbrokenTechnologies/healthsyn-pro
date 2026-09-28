import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FlaskConical } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { PageHeader, MetricCard } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState, ErrorState, LoadingRows, PermissionDenied } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { dt } from "@/lib/format";

const FLOW = ["sample_pending", "sample_collected", "processing", "report_ready", "report_approved", "delivered"] as const;

export const Route = createFileRoute("/_authenticated/diagnostics")({
  head: () => ({
    meta: [
      { title: "Diagnostics Workflow — MediCore" },
      { name: "description", content: "Track samples, processing, report readiness and approval across the lab." },
      { property: "og:title", content: "Diagnostics Workflow — MediCore" },
      { property: "og:description", content: "Sample to report-approval pipeline for the branch lab." },
    ],
  }),
  component: DiagnosticsPage,
});

function DiagnosticsPage() {
  const { branchId, can } = useSession();
  const qc = useQueryClient();
  const [filter, setFilter] = useState("all");

  const query = useQuery({
    queryKey: ["diagnostics", branchId, filter],
    enabled: !!branchId,
    queryFn: async () => {
      let q = supabase
        .from("diagnostic_reports")
        .select("*, patient:patients(full_name, patient_code, mobile), service:services(service_name, turnaround_hours)")
        .eq("branch_id", branchId!)
        .order("created_at", { ascending: false })
        .limit(60);
      if (filter !== "all") q = q.eq("status", filter);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  const advance = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from("diagnostic_reports")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Report status updated");
      void qc.invalidateQueries({ queryKey: ["diagnostics"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!can("report.view")) return <PermissionDenied permission="report.view" />;

  const rows = query.data ?? [];
  const count = (s: string) => rows.filter((r) => r.status === s).length;

  return (
    <>
      <PageHeader title="Diagnostics" description="Sample collection through report approval." />

      <section className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Sample pending" value={String(count("sample_pending"))} tone="warning" />
        <MetricCard label="Processing" value={String(count("processing"))} />
        <MetricCard label="Report ready" value={String(count("report_ready"))} tone="success" />
        <MetricCard label="Delivered" value={String(count("delivered"))} />
      </section>

      <div className="mb-4">
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-[220px]" aria-label="Filter report status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All stages</SelectItem>
            {FLOW.map((s) => (
              <SelectItem key={s} value={s}>
                {s.replace(/_/g, " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {query.isLoading ? (
        <LoadingRows />
      ) : query.error ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState title="Nothing in the pipeline" icon={<FlaskConical className="h-5 w-5" />} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((r) => {
            const idx = FLOW.indexOf(r.status as (typeof FLOW)[number]);
            const next = idx >= 0 && idx < FLOW.length - 2 ? FLOW[idx + 1] : null;
            return (
              <li key={r.id} className="rounded-lg border bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{r.patient?.full_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {r.report_number} · {r.service?.service_name}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Updated {dt(r.updated_at)}</p>
                <div className="mt-3 flex gap-2">
                  {next && can("report.edit") ? (
                    <Button size="sm" variant="outline" onClick={() => advance.mutate({ id: r.id, status: next })}>
                      Mark {next.replace(/_/g, " ")}
                    </Button>
                  ) : null}
                  {r.status === "report_ready" && can("report.approve") ? (
                    <Button size="sm" onClick={() => advance.mutate({ id: r.id, status: "report_approved" })}>
                      Approve
                    </Button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
