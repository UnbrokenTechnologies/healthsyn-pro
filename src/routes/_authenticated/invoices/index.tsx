import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Receipt } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { PageHeader, MetricCard } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState, ErrorState, LoadingRows, PermissionDenied } from "@/components/common/states";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { dateOnly, money } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/invoices/")({
  head: () => ({
    meta: [
      { title: "Invoices — MediCore" },
      { name: "description", content: "Search invoices, track dues and collect outstanding payments." },
      { property: "og:title", content: "Invoices — MediCore" },
      { property: "og:description", content: "Branch invoice register with dues and refunds." },
    ],
  }),
  component: InvoicesPage,
});

function InvoicesPage() {
  const { branchId, can } = useSession();
  const [term, setTerm] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(0);
  const size = 20;

  const query = useQuery({
    queryKey: ["invoices", branchId, term, status, page],
    enabled: !!branchId,
    queryFn: async () => {
      let q = supabase
        .from("invoices")
        .select("*, patient:patients(id, full_name, patient_code, mobile)", { count: "exact" })
        .eq("branch_id", branchId!)
        .order("invoice_date", { ascending: false })
        .range(page * size, page * size + size - 1);
      if (status !== "all") q = q.eq("payment_status", status);
      if (term.trim().length >= 2) q = q.ilike("invoice_number", `%${term.trim()}%`);
      const { data, error, count } = await q;
      if (error) throw error;
      return { rows: data, count: count ?? 0 };
    },
  });

  if (!can("billing.view")) return <PermissionDenied permission="billing.view" />;

  const rows = query.data?.rows ?? [];
  const totalDue = rows.reduce((s, r) => s + Number(r.due_amount), 0);
  const totalNet = rows.reduce((s, r) => s + Number(r.net_amount), 0);

  return (
    <>
      <PageHeader title="Invoices" description="Every bill raised at this branch." />

      <section className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Invoices (page)" value={String(rows.length)} />
        <MetricCard label="Billed (page)" value={money(totalNet)} />
        <MetricCard label="Due (page)" value={money(totalDue)} tone={totalDue > 0 ? "danger" : "default"} />
        <MetricCard label="Total records" value={String(query.data?.count ?? 0)} />
      </section>

      <div className="mb-4 flex flex-wrap gap-2">
        <Input
          className="max-w-xs"
          placeholder="Search invoice number…"
          value={term}
          onChange={(e) => {
            setTerm(e.target.value);
            setPage(0);
          }}
          aria-label="Search invoices"
        />
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v);
            setPage(0);
          }}
        >
          <SelectTrigger className="w-[180px]" aria-label="Filter payment status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {["all", "due", "partial", "paid", "refunded"].map((s) => (
              <SelectItem key={s} value={s}>
                {s === "all" ? "All statuses" : s}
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
        <EmptyState title="No invoices found" icon={<Receipt className="h-5 w-5" />} />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-lg border bg-card md:block">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Invoice</th>
                  <th className="px-3 py-2">Patient</th>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2 text-right">Net</th>
                  <th className="px-3 py-2 text-right">Paid</th>
                  <th className="px-3 py-2 text-right">Due</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-muted/40">
                    <td className="px-3 py-2">
                      <Link to="/invoices/$invoiceId" params={{ invoiceId: r.id }} className="text-primary hover:underline">
                        {r.invoice_number}
                      </Link>
                    </td>
                    <td className="px-3 py-2">
                      {r.patient?.full_name}
                      <span className="block text-xs text-muted-foreground">{r.patient?.mobile}</span>
                    </td>
                    <td className="px-3 py-2">{dateOnly(r.invoice_date)}</td>
                    <td className="tabular px-3 py-2 text-right">{money(r.net_amount)}</td>
                    <td className="tabular px-3 py-2 text-right">{money(r.paid_amount)}</td>
                    <td className="tabular px-3 py-2 text-right">{money(r.due_amount)}</td>
                    <td className="px-3 py-2">
                      <StatusBadge status={r.payment_status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-3 md:hidden">
            {rows.map((r) => (
              <li key={r.id} className="rounded-lg border bg-card p-4">
                <div className="flex items-start justify-between">
                  <Link to="/invoices/$invoiceId" params={{ invoiceId: r.id }} className="font-medium text-primary">
                    {r.invoice_number}
                  </Link>
                  <StatusBadge status={r.payment_status} />
                </div>
                <p className="mt-1 text-sm">{r.patient?.full_name}</p>
                <p className="text-xs text-muted-foreground">
                  {dateOnly(r.invoice_date)} · Net {money(r.net_amount)} · Due {money(r.due_amount)}
                </p>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              Page {page + 1} of {Math.max(1, Math.ceil((query.data?.count ?? 0) / size))}
            </span>
            <span className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={(page + 1) * size >= (query.data?.count ?? 0)}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </span>
          </div>
        </>
      )}
    </>
  );
}
