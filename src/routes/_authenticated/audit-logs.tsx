import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ScrollText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState, ErrorState, LoadingRows, PermissionDenied } from "@/components/common/states";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { dt } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/audit-logs")({
  head: () => ({
    meta: [
      { title: "Audit Trail — MediCore" },
      { name: "description", content: "Immutable record of every billing, payment, refund and delivery action." },
      { property: "og:title", content: "Audit Trail — MediCore" },
      { property: "og:description", content: "Who did what, when, and from which counter." },
    ],
  }),
  component: AuditLogsPage,
});

function AuditLogsPage() {
  const { branchId, can } = useSession();
  const [module, setModule] = useState("all");
  const [term, setTerm] = useState("");

  const query = useQuery({
    queryKey: ["audit-logs", branchId, module, term],
    enabled: !!branchId,
    queryFn: async () => {
      let q = supabase
        .from("audit_logs")
        .select("*, employee:employees!employee_id(full_name, employee_code), counter:billing_counters(counter_name)")
        .eq("branch_id", branchId!)
        .order("created_at", { ascending: false })
        .limit(100);
      if (module !== "all") q = q.eq("module", module);
      if (term.trim().length >= 2) q = q.ilike("action", `%${term.trim()}%`);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  if (!can("audit.view")) return <PermissionDenied permission="audit.view" />;

  return (
    <>
      <PageHeader title="Audit trail" description="Every sensitive action is logged and cannot be edited or deleted." />

      <div className="mb-4 flex flex-wrap gap-2">
        <Input className="max-w-xs" placeholder="Search action…" value={term} onChange={(e) => setTerm(e.target.value)} aria-label="Search audit log" />
        <Select value={module} onValueChange={setModule}>
          <SelectTrigger className="w-[200px]" aria-label="Filter module">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {["all", "billing", "payment", "counter", "patient", "booking", "report", "admin"].map((m) => (
              <SelectItem key={m} value={m}>
                {m === "all" ? "All modules" : m}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {query.isLoading ? (
        <LoadingRows />
      ) : query.error ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : query.data!.length === 0 ? (
        <EmptyState title="No audit entries" icon={<ScrollText className="h-5 w-5" />} />
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {query.data!.map((l) => (
            <li key={l.id} className="px-4 py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{l.action}</span>
                <span className="text-xs text-muted-foreground">{dt(l.created_at)}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {l.module} · {l.employee ? `${l.employee.full_name} (${l.employee.employee_code})` : "system"}
                {l.counter?.counter_name ? ` · ${l.counter.counter_name}` : ""}
              </p>
              {l.new_values ? (
                <pre className="mt-1 overflow-x-auto rounded bg-muted/50 p-2 text-[11px] text-muted-foreground">
                  {JSON.stringify(l.new_values)}
                </pre>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
