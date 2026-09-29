import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Building2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState, ErrorState, LoadingRows, PermissionDenied } from "@/components/common/states";
import { timeOnly } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/branches")({
  head: () => ({
    meta: [
      { title: "Branches & Counters — MediCore" },
      { name: "description", content: "Branch registry with billing counters, timings and invoice prefixes." },
      { property: "og:title", content: "Branches & Counters — MediCore" },
      { property: "og:description", content: "Every branch and its billing counters in one place." },
    ],
  }),
  component: BranchesPage,
});

function BranchesPage() {
  const { can } = useSession();

  const query = useQuery({
    queryKey: ["branches-admin"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("branches")
        .select("*, counters:billing_counters(id, counter_code, counter_name, counter_type, status)")
        .order("branch_name");
      if (error) throw error;
      return data;
    },
  });

  if (!can("branch.view")) return <PermissionDenied permission="branch.view" />;

  return (
    <>
      <PageHeader title="Branches & counters" description="Locations, timings and billing counters." />

      {query.isLoading ? (
        <LoadingRows />
      ) : query.error ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : query.data!.length === 0 ? (
        <EmptyState title="No branches configured" icon={<Building2 className="h-5 w-5" />} />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {query.data!.map((b) => (
            <li key={b.id} className="rounded-lg border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-medium">{b.branch_name}</h2>
                  <p className="text-xs text-muted-foreground">
                    {b.branch_code} · {[b.city, b.state].filter(Boolean).join(", ")}
                  </p>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <dl className="mt-3 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
                <p>Phone: {b.phone ?? "—"}</p>
                <p>GSTIN: {b.gst_number ?? "—"}</p>
                <p>Invoice prefix: {b.invoice_prefix}</p>
                <p>
                  Hours: {b.opening_time ? timeOnly(`1970-01-01T${b.opening_time}`) : "—"} –{" "}
                  {b.closing_time ? timeOnly(`1970-01-01T${b.closing_time}`) : "—"}
                </p>
              </dl>
              <div className="mt-3">
                <p className="text-xs font-medium uppercase text-muted-foreground">Counters</p>
                <ul className="mt-1 flex flex-wrap gap-2">
                  {(b.counters ?? []).map((c) => (
                    <li key={c.id} className="rounded-md border px-2 py-1 text-xs">
                      {c.counter_name} · {c.counter_type}
                    </li>
                  ))}
                  {(b.counters ?? []).length === 0 ? <li className="text-xs text-muted-foreground">None</li> : null}
                </ul>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
