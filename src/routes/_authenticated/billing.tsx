import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { useOpenSession } from "@/hooks/useCounterSession";
import { PageHeader } from "@/components/common/PageHeader";
import { PermissionDenied } from "@/components/common/states";
import { PatientPicker, type PickedPatient } from "@/components/patients/PatientPicker";
import { ServicePicker, type SelectedService } from "@/components/billing/ServicePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { money } from "@/lib/format";

const MODES = ["cash", "card", "upi", "online", "bank", "cheque", "wallet"] as const;

export const Route = createFileRoute("/_authenticated/billing")({
  validateSearch: (search: Record<string, unknown>): { bookingId?: string } =>
    typeof search["bookingId"] === "string" ? { bookingId: search["bookingId"] } : {},
  head: () => ({
    meta: [
      { title: "Billing Counter — MediCore" },
      { name: "description", content: "Create invoices, apply discounts and collect payments at the billing counter." },
      { property: "og:title", content: "Billing Counter — MediCore" },
      { property: "og:description", content: "Fast counter billing with split payments and instant invoices." },
    ],
  }),
  component: BillingPage,
});

interface PaymentLine {
  mode: string;
  amount: string;
  reference: string;
}

function BillingPage() {
  const { branchId, can, employee } = useSession();
  const { bookingId } = Route.useSearch();
  const { data: session } = useOpenSession();
  const navigate = useNavigate();

  const [patient, setPatient] = useState<PickedPatient | null>(null);
  const [items, setItems] = useState<SelectedService[]>([]);
  const [remarks, setRemarks] = useState("");
  const [payments, setPayments] = useState<PaymentLine[]>([{ mode: "cash", amount: "", reference: "" }]);

  const booking = useQuery({
    queryKey: ["booking-for-billing", bookingId],
    enabled: !!bookingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("id, patient:patients(id, patient_code, full_name, mobile, age, gender), items:booking_items(quantity, unit_price, service:services(id, service_code, service_name, mrp))")
        .eq("id", bookingId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    const b = booking.data;
    if (!b) return;
    if (b.patient) setPatient(b.patient);
    setItems(
      (b.items ?? [])
        .filter((i) => i.service)
        .map((i) => ({
          id: i.service!.id,
          service_code: i.service!.service_code,
          service_name: i.service!.service_name,
          mrp: Number(i.service!.mrp),
          unit_price: Number(i.unit_price),
          quantity: i.quantity,
          discount: 0,
        })),
    );
  }, [booking.data]);

  const totals = useMemo(() => {
    const gross = items.reduce((s, i) => s + i.unit_price * i.quantity, 0);
    const discount = items.reduce((s, i) => s + i.discount, 0);
    const net = gross - discount;
    const tendered = payments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    return { gross, discount, net, tendered, due: net - tendered };
  }, [items, payments]);

  const discountPct = totals.gross > 0 ? (totals.discount / totals.gross) * 100 : 0;
  const overLimit = discountPct > (employee?.discount_limit ?? 0);
  const needsOpenCounter = payments.some((p) => p.mode === "cash" && Number(p.amount) > 0) && !session;

  const mutation = useMutation({
    mutationFn: async () => {
      if (!patient) throw new Error("Select a patient first");
      if (items.length === 0) throw new Error("Add at least one service");
      if (totals.due < 0) throw new Error("Payment cannot exceed the invoice amount");
      const { data, error } = await supabase.rpc("create_invoice", {
        _branch: branchId!,
        _counter: session?.counter_id ?? null,
        _session: session?.id ?? null,
        _patient: patient.id,
        _booking: bookingId ?? null,
        _items: items.map((i) => ({
          service_id: i.id,
          description: i.service_name,
          quantity: i.quantity,
          mrp: i.mrp,
          unit_price: i.unit_price,
          discount: i.discount,
        })) as never,
        _payments: payments
          .filter((p) => Number(p.amount) > 0)
          .map((p) => ({ mode: p.mode, amount: Number(p.amount), reference: p.reference || null })) as never,
        _remarks: remarks || null,
      } as never);
      if (error) throw error;
      return data as { invoice_id: string; invoice_number: string };
    },
    onSuccess: (res) => {
      toast.success(`Invoice ${res.invoice_number} created`);
      void navigate({ to: "/invoices/$invoiceId", params: { invoiceId: res.invoice_id } });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!can("billing.create")) return <PermissionDenied permission="billing.create" />;

  return (
    <>
      <PageHeader
        title="Billing counter"
        description={
          session
            ? `Billing on ${session.counter?.counter_name ?? "counter"}`
            : "No counter session is open — cash collection is disabled."
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <section className="rounded-lg border bg-card p-4">
            <h2 className="mb-3 text-sm font-medium">Patient</h2>
            <PatientPicker value={patient} onChange={setPatient} />
          </section>

          <section className="rounded-lg border bg-card p-4">
            <h2 className="mb-3 text-sm font-medium">Services</h2>
            <ServicePicker selected={items} onChange={setItems} />

            {items.length > 0 ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[560px] text-sm">
                  <thead className="text-left text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="py-2">Service</th>
                      <th className="py-2 w-20">Qty</th>
                      <th className="py-2 w-28">Rate</th>
                      <th className="py-2 w-28">Discount</th>
                      <th className="py-2 w-28 text-right">Amount</th>
                      <th className="py-2 w-10" />
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {items.map((i, idx) => (
                      <tr key={i.id}>
                        <td className="py-2 pr-2">{i.service_name}</td>
                        <td className="py-2 pr-2">
                          <Input
                            type="number"
                            min={1}
                            value={i.quantity}
                            aria-label={`Quantity for ${i.service_name}`}
                            onChange={(e) =>
                              setItems((prev) =>
                                prev.map((x, j) => (j === idx ? { ...x, quantity: Math.max(1, Number(e.target.value) || 1) } : x)),
                              )
                            }
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <Input
                            type="number"
                            min={0}
                            value={i.unit_price}
                            aria-label={`Rate for ${i.service_name}`}
                            onChange={(e) =>
                              setItems((prev) => prev.map((x, j) => (j === idx ? { ...x, unit_price: Number(e.target.value) || 0 } : x)))
                            }
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <Input
                            type="number"
                            min={0}
                            value={i.discount}
                            aria-label={`Discount for ${i.service_name}`}
                            onChange={(e) =>
                              setItems((prev) => prev.map((x, j) => (j === idx ? { ...x, discount: Number(e.target.value) || 0 } : x)))
                            }
                          />
                        </td>
                        <td className="tabular py-2 text-right">{money(i.unit_price * i.quantity - i.discount)}</td>
                        <td className="py-2 text-right">
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Remove ${i.service_name}`}
                            onClick={() => setItems((prev) => prev.filter((_, j) => j !== idx))}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </section>

          <section className="rounded-lg border bg-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-medium">Payment</h2>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setPayments((p) => [...p, { mode: "upi", amount: "", reference: "" }])}
              >
                Split payment
              </Button>
            </div>
            <div className="space-y-3">
              {payments.map((p, idx) => (
                <div key={idx} className="grid gap-2 sm:grid-cols-[150px_1fr_1fr_auto]">
                  <Select
                    value={p.mode}
                    onValueChange={(v) => setPayments((prev) => prev.map((x, j) => (j === idx ? { ...x, mode: v } : x)))}
                  >
                    <SelectTrigger aria-label="Payment mode"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {MODES.map((m) => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    type="number"
                    min={0}
                    placeholder="Amount"
                    aria-label="Amount"
                    value={p.amount}
                    onChange={(e) => setPayments((prev) => prev.map((x, j) => (j === idx ? { ...x, amount: e.target.value } : x)))}
                  />
                  <Input
                    placeholder="Reference / txn id"
                    aria-label="Transaction reference"
                    value={p.reference}
                    onChange={(e) => setPayments((prev) => prev.map((x, j) => (j === idx ? { ...x, reference: e.target.value } : x)))}
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Remove payment line"
                    disabled={payments.length === 1}
                    onClick={() => setPayments((prev) => prev.filter((_, j) => j !== idx))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setPayments([{ mode: payments[0]?.mode ?? "cash", amount: String(totals.net), reference: "" }])}
              >
                Pay full {money(totals.net)}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setPayments([{ mode: "cash", amount: "", reference: "" }])}>
                Bill as due
              </Button>
            </div>
          </section>
        </div>

        <aside className="h-fit space-y-3 rounded-lg border bg-card p-4 lg:sticky lg:top-20">
          <h2 className="text-sm font-medium">Summary</h2>
          <Row label="Gross" value={money(totals.gross)} />
          <Row label="Discount" value={`- ${money(totals.discount)}`} />
          <Row label="Net payable" value={money(totals.net)} strong />
          <Row label="Tendered" value={money(totals.tendered)} />
          <Row label="Balance due" value={money(Math.max(0, totals.due))} strong />

          {overLimit ? (
            <p className="flex gap-2 rounded-md bg-warning/10 p-2 text-xs text-warning-foreground">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
              Discount of {discountPct.toFixed(1)}% is above your {employee?.discount_limit ?? 0}% limit and needs approval.
            </p>
          ) : null}
          {needsOpenCounter ? (
            <p className="flex gap-2 rounded-md bg-destructive/10 p-2 text-xs text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
              Open your counter before taking cash.
            </p>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="rem">Remarks</Label>
            <Textarea id="rem" rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </div>

          <Button className="w-full" disabled={mutation.isPending || needsOpenCounter} onClick={() => mutation.mutate()}>
            Generate invoice
          </Button>
        </aside>
      </div>
    </>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between text-sm ${strong ? "font-semibold" : "text-muted-foreground"}`}>
      <span>{label}</span>
      <span className="tabular">{value}</span>
    </div>
  );
}
