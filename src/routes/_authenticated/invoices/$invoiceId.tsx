import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Printer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { useOpenSession } from "@/hooks/useCounterSession";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { CenteredSpinner, EmptyState, ErrorState } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { dt, money } from "@/lib/format";

const MODES = ["cash", "card", "upi", "online", "bank", "cheque", "wallet"];

export const Route = createFileRoute("/_authenticated/invoices/$invoiceId")({
  head: () => ({
    meta: [
      { title: "Invoice — MediCore" },
      { name: "description", content: "Printable invoice with items, payments, dues and refunds." },
      { property: "og:title", content: "Invoice — MediCore" },
      { property: "og:description", content: "Printable healthcare invoice and receipt history." },
    ],
  }),
  component: InvoiceDetail,
});

function InvoiceDetail() {
  const { invoiceId } = Route.useParams();
  const { can } = useSession();
  const { data: session } = useOpenSession();
  const qc = useQueryClient();

  const [payOpen, setPayOpen] = useState(false);
  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState("cash");
  const [payRef, setPayRef] = useState("");

  const [refundOpen, setRefundOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundMode, setRefundMode] = useState("cash");
  const [refundReason, setRefundReason] = useState("");

  const query = useQuery({
    queryKey: ["invoice", invoiceId],
    queryFn: async () => {
      const [inv, items, pays, refunds] = await Promise.all([
        supabase
          .from("invoices")
          .select("*, patient:patients(id, full_name, patient_code, mobile, age, gender, address), branch:branches(*)")
          .eq("id", invoiceId)
          .maybeSingle(),
        supabase.from("invoice_items").select("*").eq("invoice_id", invoiceId),
        supabase.from("payments").select("*").eq("invoice_id", invoiceId).order("received_at", { ascending: false }),
        supabase.from("refunds").select("*").eq("invoice_id", invoiceId).order("created_at", { ascending: false }),
      ]);
      if (inv.error) throw inv.error;
      return { inv: inv.data, items: items.data ?? [], pays: pays.data ?? [], refunds: refunds.data ?? [] };
    },
  });

  const collect = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("collect_payment", {
        _invoice: invoiceId,
        _amount: Number(payAmount),
        _mode: payMode,
        _session: session?.id ?? null,
        _reference: payRef || null,
      } as never);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Payment collected");
      setPayOpen(false);
      setPayAmount("");
      setPayRef("");
      void qc.invalidateQueries({ queryKey: ["invoice", invoiceId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const refund = useMutation({
    mutationFn: async () => {
      if (refundReason.trim().length < 5) throw new Error("Please give a reason for the refund");
      const { error } = await supabase.rpc("process_refund", {
        _invoice: invoiceId,
        _amount: Number(refundAmount),
        _mode: refundMode,
        _reason: refundReason,
        _session: session?.id ?? null,
      } as never);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Refund processed");
      setRefundOpen(false);
      setRefundAmount("");
      setRefundReason("");
      void qc.invalidateQueries({ queryKey: ["invoice", invoiceId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (query.isLoading) return <CenteredSpinner label="Loading invoice" />;
  if (query.error) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  const d = query.data!;
  if (!d.inv) return <EmptyState title="Invoice not found" />;

  const inv = d.inv;

  return (
    <>
      <div className="no-print">
        <PageHeader
          title={`Invoice ${inv.invoice_number}`}
          description={`${dt(inv.invoice_date)} · ${inv.branch?.branch_name ?? ""}`}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="mr-1.5 h-4 w-4" /> Print
              </Button>
              {can("payment.collect") && Number(inv.due_amount) > 0 ? (
                <Dialog open={payOpen} onOpenChange={setPayOpen}>
                  <DialogTrigger asChild>
                    <Button>Collect {money(inv.due_amount)}</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Collect payment</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="amt">Amount</Label>
                        <Input id="amt" type="number" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Mode</Label>
                        <Select value={payMode} onValueChange={setPayMode}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {MODES.map((m) => (
                              <SelectItem key={m} value={m}>{m}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="ref">Reference</Label>
                        <Input id="ref" value={payRef} onChange={(e) => setPayRef(e.target.value)} />
                      </div>
                      {payMode === "cash" && !session ? (
                        <p className="text-xs text-destructive">Open your counter before accepting cash.</p>
                      ) : null}
                    </div>
                    <DialogFooter>
                      <Button disabled={collect.isPending} onClick={() => collect.mutate()}>
                        Collect
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              ) : null}
              {can("payment.refund") && Number(inv.paid_amount) - Number(inv.refunded_amount) > 0 ? (
                <Dialog open={refundOpen} onOpenChange={setRefundOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline">Refund</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Process refund</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="ramt">Amount</Label>
                        <Input id="ramt" type="number" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Mode</Label>
                        <Select value={refundMode} onValueChange={setRefundMode}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {MODES.map((m) => (
                              <SelectItem key={m} value={m}>{m}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="rr">Reason</Label>
                        <Textarea id="rr" rows={2} value={refundReason} onChange={(e) => setRefundReason(e.target.value)} />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button disabled={refund.isPending} onClick={() => refund.mutate()}>
                        Process refund
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              ) : null}
            </div>
          }
        />
      </div>

      <article className="print-area space-y-4 rounded-lg border bg-card p-5">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
          <div>
            <h2 className="text-lg font-semibold">{inv.branch?.branch_name}</h2>
            <p className="text-xs text-muted-foreground">
              {[inv.branch?.address, inv.branch?.city, inv.branch?.state, inv.branch?.pincode].filter(Boolean).join(", ")}
            </p>
            <p className="text-xs text-muted-foreground">
              {inv.branch?.phone} {inv.branch?.gst_number ? `· GSTIN ${inv.branch.gst_number}` : ""}
            </p>
          </div>
          <div className="text-right text-sm">
            <p className="font-semibold">{inv.invoice_number}</p>
            <p className="text-xs text-muted-foreground">{dt(inv.invoice_date)}</p>
            <div className="mt-1 flex justify-end">
              <StatusBadge status={inv.payment_status} />
            </div>
          </div>
        </header>

        <section className="grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase text-muted-foreground">Billed to</p>
            <p className="font-medium">{inv.patient?.full_name}</p>
            <p className="text-xs text-muted-foreground">
              {inv.patient?.patient_code} · {inv.patient?.age ?? "—"}/{inv.patient?.gender ?? "—"} · {inv.patient?.mobile}
            </p>
            <p className="text-xs text-muted-foreground">{inv.patient?.address}</p>
          </div>
        </section>

        <table className="w-full text-sm">
          <thead className="border-y text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="py-2">Description</th>
              <th className="py-2 text-right">Qty</th>
              <th className="py-2 text-right">Rate</th>
              <th className="py-2 text-right">Discount</th>
              <th className="py-2 text-right">Tax</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {d.items.map((i) => (
              <tr key={i.id}>
                <td className="py-2">{i.description}</td>
                <td className="tabular py-2 text-right">{i.quantity}</td>
                <td className="tabular py-2 text-right">{money(i.unit_price)}</td>
                <td className="tabular py-2 text-right">{money(i.discount)}</td>
                <td className="tabular py-2 text-right">{money(i.tax_amount)}</td>
                <td className="tabular py-2 text-right">{money(i.net_amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ml-auto w-full max-w-xs space-y-1 text-sm">
          <Row label="Gross" value={money(inv.gross_amount)} />
          <Row label="Discount" value={`- ${money(inv.discount_amount)}`} />
          <Row label="Taxable" value={money(inv.taxable_amount)} />
          {Number(inv.total_tax) > 0 ? (
            <>
              <Row label="CGST" value={money(inv.cgst)} />
              <Row label="SGST" value={money(inv.sgst)} />
            </>
          ) : null}
          <Row label="Net payable" value={money(inv.net_amount)} strong />
          <Row label="Paid" value={money(inv.paid_amount)} />
          {Number(inv.refunded_amount) > 0 ? <Row label="Refunded" value={money(inv.refunded_amount)} /> : null}
          <Row label="Balance due" value={money(inv.due_amount)} strong />
        </div>

        <footer className="border-t pt-3 text-xs text-muted-foreground">
          {inv.remarks ? <p>Remarks: {inv.remarks}</p> : null}
          <p>This is a computer generated invoice.</p>
        </footer>
      </article>

      <section className="no-print mt-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border bg-card p-4">
          <h2 className="mb-2 text-sm font-medium">Receipts</h2>
          {d.pays.length === 0 ? (
            <p className="text-sm text-muted-foreground">No payment collected yet.</p>
          ) : (
            <ul className="divide-y text-sm">
              {d.pays.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2">
                  <span>
                    {p.payment_number}
                    <span className="block text-xs text-muted-foreground">
                      {dt(p.received_at)} · {p.payment_mode}
                      {p.transaction_reference ? ` · ${p.transaction_reference}` : ""}
                    </span>
                  </span>
                  <span className="tabular">{money(p.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-lg border bg-card p-4">
          <h2 className="mb-2 text-sm font-medium">Refunds</h2>
          {d.refunds.length === 0 ? (
            <p className="text-sm text-muted-foreground">No refunds on this invoice.</p>
          ) : (
            <ul className="divide-y text-sm">
              {d.refunds.map((r) => (
                <li key={r.id} className="flex items-center justify-between py-2">
                  <span>
                    {r.refund_number}
                    <span className="block text-xs text-muted-foreground">
                      {dt(r.created_at)} · {r.refund_mode} · {r.reason}
                    </span>
                  </span>
                  <span className="tabular">{money(r.refund_amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between ${strong ? "font-semibold" : "text-muted-foreground"}`}>
      <span>{label}</span>
      <span className="tabular">{value}</span>
    </div>
  );
}
