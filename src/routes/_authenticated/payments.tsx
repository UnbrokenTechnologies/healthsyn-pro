import { ReceiptDialog } from "@/components/payments/ReceiptDialog";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { PageHeader, MetricCard } from "@/components/common/PageHeader";
import { EmptyState, ErrorState, LoadingRows, PermissionDenied } from "@/components/common/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { dt, money } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/payments")({
  head: () => ({
    meta: [
      { title: "Payments & Dues — MediCore" },
      { name: "description", content: "Receipts collected today and outstanding dues awaiting collection." },
      { property: "og:title", content: "Payments & Dues — MediCore" },
      { property: "og:description", content: "Track receipts, modes of payment and pending dues." },
    ],
  }),
  component: PaymentsPage,
});

function PaymentsPage() {
  const { branchId, can } = useSession();
  const [tab, setTab] = useState("receipts");

  const receipts = useQuery({
    queryKey: ["payments", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select("*, patient:patients(full_name, patient_code), invoice:invoices(id, invoice_number)")
        .eq("branch_id", branchId!)
        .order("received_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });

  const dues = useQuery({
    queryKey: ["dues", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invoices")
        .select("id, invoice_number, invoice_date, net_amount, due_amount, patient:patients(full_name, patient_code, mobile)")
        .eq("branch_id", branchId!)
        .gt("due_amount", 0)
        .order("invoice_date", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });

  if (!can("payment.view")) return <PermissionDenied permission="payment.view" />;

  const collected = (receipts.data ?? []).reduce((s, p) => s + Number(p.amount), 0);
  const outstanding = (dues.data ?? []).reduce((s, d) => s + Number(d.due_amount), 0);

  return (
    <>
      <PageHeader title="Payments & dues" description="Receipts collected and outstanding balances." />

      <section className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Recent receipts" value={String(receipts.data?.length ?? 0)} />
        <MetricCard label="Collected (recent)" value={money(collected)} tone="success" />
        <MetricCard label="Open due bills" value={String(dues.data?.length ?? 0)} />
        <MetricCard label="Outstanding" value={money(outstanding)} tone={outstanding > 0 ? "danger" : "default"} />
      </section>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="receipts">Receipts</TabsTrigger>
          <TabsTrigger value="dues">Due collection</TabsTrigger>
        </TabsList>

        <TabsContent value="receipts">
          {receipts.isLoading ? (
            <LoadingRows />
          ) : receipts.error ? (
            <ErrorState error={receipts.error} onRetry={() => void receipts.refetch()} />
          ) : receipts.data!.length === 0 ? (
            <EmptyState title="No payments recorded" icon={<Wallet className="h-5 w-5" />} />
          ) : (
            <div className="overflow-x-auto rounded-lg border bg-card">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Receipt</th>
                    <th className="px-3 py-2">Patient</th>
                    <th className="px-3 py-2">Invoice</th>
                    <th className="px-3 py-2">Received</th>
                    <th className="px-3 py-2">Mode</th>
                    <th className="px-3 py-2 text-right">Amount</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {receipts.data!.map((p) => (
                    <tr key={p.id} className="hover:bg-muted/40">
                      <td className="px-3 py-2">{p.payment_number}</td>
                      <td className="px-3 py-2">{p.patient?.full_name}</td>
                      <td className="px-3 py-2">
                        {p.invoice ? (
                          <Link to="/invoices/$invoiceId" params={{ invoiceId: p.invoice.id }} className="text-primary hover:underline">
                            {p.invoice.invoice_number}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-3 py-2">{dt(p.received_at)}</td>
                      <td className="px-3 py-2">{p.payment_mode}</td>
                      <td className="tabular px-3 py-2 text-right">{money(p.amount)}</td>
                      <td className="px-3 py-2"><ReceiptDialog receipt={p} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="dues">
          {dues.isLoading ? (
            <LoadingRows />
          ) : dues.error ? (
            <ErrorState error={dues.error} onRetry={() => void dues.refetch()} />
          ) : dues.data!.length === 0 ? (
            <EmptyState title="No outstanding dues" description="Every invoice at this branch is fully settled." />
          ) : (
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {dues.data!.map((d) => (
                <li key={d.id} className="rounded-lg border bg-card p-4">
                  <p className="font-medium">{d.patient?.full_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {d.patient?.patient_code} · {d.patient?.mobile}
                  </p>
                  <p className="mt-2 text-sm">
                    {d.invoice_number} · due <span className="font-semibold">{money(d.due_amount)}</span> of {money(d.net_amount)}
                  </p>
                  <Button asChild size="sm" className="mt-3">
                    <Link to="/invoices/$invoiceId" params={{ invoiceId: d.id }}>
                      Collect
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </>
  );
}
