import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Activity, FileText, Receipt, Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, MetricCard } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { CenteredSpinner, EmptyState, ErrorState } from "@/components/common/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { money, dt, dateOnly } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/patients/$patientId")({
  head: () => ({
    meta: [
      { title: "Patient Profile — MediCore" },
      { name: "description", content: "Bookings, billing, payments, dues, reports and delivery history for a patient." },
      { property: "og:title", content: "Patient Profile — MediCore" },
      { property: "og:description", content: "Full clinical and financial history for a patient." },
    ],
  }),
  component: PatientProfile,
});

function PatientProfile() {
  const { patientId } = Route.useParams();

  const query = useQuery({
    queryKey: ["patient", patientId],
    queryFn: async () => {
      const [patient, bookings, invoices, payments, reports, deliveries] = await Promise.all([
        supabase.from("patients").select("*, doctor:doctors(full_name), branch:branches(branch_name)").eq("id", patientId).maybeSingle(),
        supabase.from("bookings").select("id, booking_number, status, booking_date, total_amount").eq("patient_id", patientId).order("created_at", { ascending: false }),
        supabase.from("invoices").select("id, invoice_number, invoice_date, net_amount, paid_amount, due_amount, refunded_amount, payment_status, status").eq("patient_id", patientId).order("invoice_date", { ascending: false }),
        supabase.from("payments").select("id, payment_number, amount, payment_mode, received_at, status").eq("patient_id", patientId).order("received_at", { ascending: false }),
        supabase.from("diagnostic_reports").select("id, report_number, status, report_date, service:services(service_name)").eq("patient_id", patientId).order("report_date", { ascending: false }),
        supabase.from("report_delivery_logs").select("*, employee:employees(full_name, employee_code), report:diagnostic_reports(report_number)").eq("patient_id", patientId).order("delivered_at", { ascending: false }),
      ]);
      if (patient.error) throw patient.error;
      return {
        patient: patient.data,
        bookings: bookings.data ?? [],
        invoices: invoices.data ?? [],
        payments: payments.data ?? [],
        reports: reports.data ?? [],
        deliveries: deliveries.data ?? [],
      };
    },
  });

  if (query.isLoading) return <CenteredSpinner label="Loading patient" />;
  if (query.error) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  const d = query.data!;
  if (!d.patient) return <EmptyState title="Patient not found" />;

  const billed = d.invoices.reduce((s, i) => s + Number(i.net_amount), 0);
  const paid = d.invoices.reduce((s, i) => s + Number(i.paid_amount), 0);
  const due = d.invoices.reduce((s, i) => s + Number(i.due_amount), 0);
  const refunded = d.invoices.reduce((s, i) => s + Number(i.refunded_amount), 0);

  const timeline = [
    ...d.bookings.map((b) => ({ at: b.booking_date, text: `Booking ${b.booking_number} created` })),
    ...d.invoices.map((i) => ({ at: i.invoice_date, text: `Invoice ${i.invoice_number} · ${money(i.net_amount)}` })),
    ...d.payments.map((p) => ({ at: p.received_at, text: `${money(p.amount)} received (${p.payment_mode})` })),
    ...d.deliveries.map((r) => ({
      at: r.delivered_at,
      text: `Report ${r.report?.report_number ?? ""} delivered to ${r.received_by_type === "patient" ? "the patient" : `${r.receiver_name} (${r.receiver_relation})`}`,
    })),
  ].sort((a, b) => String(b.at).localeCompare(String(a.at)));

  return (
    <>
      <PageHeader
        title={d.patient.full_name}
        description={`${d.patient.patient_code} · ${d.patient.age ?? "—"}/${d.patient.gender ?? "—"} · ${d.patient.mobile} · ${d.patient.branch?.branch_name ?? ""}`}
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Lifetime billing" value={money(billed)} />
        <MetricCard label="Paid" value={money(paid)} tone="success" />
        <MetricCard label="Outstanding due" value={money(due)} tone={due > 0 ? "danger" : "default"} />
        <MetricCard label="Refunded" value={money(refunded)} />
      </section>

      <Tabs defaultValue="timeline" className="mt-6">
        <TabsList className="flex w-full flex-wrap justify-start">
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="bookings">Bookings</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
          <TabsTrigger value="delivery">Delivery</TabsTrigger>
          <TabsTrigger value="profile">Profile</TabsTrigger>
        </TabsList>

        <TabsContent value="timeline">
          {timeline.length === 0 ? (
            <EmptyState title="No activity yet" icon={<Activity className="h-5 w-5" />} />
          ) : (
            <ol className="space-y-3 rounded-lg border bg-card p-4">
              {timeline.map((t, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden />
                  <div>
                    <p>{t.text}</p>
                    <p className="text-xs text-muted-foreground">{dt(t.at)}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </TabsContent>

        <TabsContent value="bookings">
          <SimpleTable
            empty="No bookings"
            head={["Booking", "Date", "Amount", "Status"]}
            rows={d.bookings.map((b) => [b.booking_number, dateOnly(b.booking_date), money(b.total_amount), <StatusBadge key={b.id} status={b.status} />])}
          />
        </TabsContent>

        <TabsContent value="invoices">
          {d.invoices.length === 0 ? (
            <EmptyState title="No invoices" icon={<Receipt className="h-5 w-5" />} />
          ) : (
            <div className="overflow-x-auto rounded-lg border bg-card">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Invoice</th>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2 text-right">Net</th>
                    <th className="px-3 py-2 text-right">Due</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {d.invoices.map((i) => (
                    <tr key={i.id} className="hover:bg-muted/40">
                      <td className="px-3 py-2">
                        <Link to="/invoices/$invoiceId" params={{ invoiceId: i.id }} className="text-primary hover:underline">
                          {i.invoice_number}
                        </Link>
                      </td>
                      <td className="px-3 py-2">{dateOnly(i.invoice_date)}</td>
                      <td className="tabular px-3 py-2 text-right">{money(i.net_amount)}</td>
                      <td className="tabular px-3 py-2 text-right">{money(i.due_amount)}</td>
                      <td className="px-3 py-2"><StatusBadge status={i.payment_status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="payments">
          <SimpleTable
            empty="No payments"
            head={["Receipt", "Received", "Mode", "Amount"]}
            rows={d.payments.map((p) => [p.payment_number, dt(p.received_at), p.payment_mode, money(p.amount)])}
          />
        </TabsContent>

        <TabsContent value="reports">
          <SimpleTable
            empty="No diagnostic reports"
            head={["Report", "Service", "Date", "Status"]}
            rows={d.reports.map((r) => [
              r.report_number,
              r.service?.service_name ?? "—",
              dateOnly(r.report_date),
              <StatusBadge key={r.id} status={r.status} />,
            ])}
          />
        </TabsContent>

        <TabsContent value="delivery">
          {d.deliveries.length === 0 ? (
            <EmptyState title="No report delivered yet" icon={<FileText className="h-5 w-5" />} />
          ) : (
            <ul className="space-y-3">
              {d.deliveries.map((r) => (
                <li key={r.id} className="rounded-lg border bg-card p-4 text-sm">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{r.report?.report_number}</p>
                    <StatusBadge status="delivered" />
                  </div>
                  <dl className="mt-2 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
                    <p>Delivered: {dt(r.delivered_at)}</p>
                    <p>Method: {r.delivery_method}</p>
                    <p>
                      Collected by:{" "}
                      {r.received_by_type === "patient" ? "Patient personally" : `${r.receiver_name} (${r.receiver_relation})`}
                    </p>
                    <p>Receiver phone: {r.receiver_phone ?? "—"}</p>
                    <p>Delivered by: {r.employee ? `${r.employee.employee_code} — ${r.employee.full_name}` : "—"}</p>
                  </dl>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="profile">
          <dl className="grid gap-3 rounded-lg border bg-card p-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <Info label="Patient ID" value={d.patient.patient_code} />
            <Info label="Mobile" value={d.patient.mobile} />
            <Info label="Alternate mobile" value={d.patient.alternate_mobile} />
            <Info label="Email" value={d.patient.email} />
            <Info label="Blood group" value={d.patient.blood_group} />
            <Info label="Patient type" value={d.patient.patient_type} />
            <Info label="Address" value={[d.patient.address, d.patient.city, d.patient.state, d.patient.pincode].filter(Boolean).join(", ")} />
            <Info label="Emergency contact" value={d.patient.emergency_contact_name ? `${d.patient.emergency_contact_name} (${d.patient.emergency_relation ?? "—"}) · ${d.patient.emergency_contact ?? ""}` : null} />
            <Info label="Referring doctor" value={d.patient.doctor?.full_name} />
            <Info label="Registered" value={dt(d.patient.created_at)} />
          </dl>
        </TabsContent>
      </Tabs>
    </>
  );
}

function Info({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{value || "—"}</dd>
    </div>
  );
}

function SimpleTable({ head, rows, empty }: { head: string[]; rows: React.ReactNode[][]; empty: string }) {
  if (rows.length === 0) return <EmptyState title={empty} icon={<Wallet className="h-5 w-5" />} />;
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full min-w-[560px] text-sm">
        <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-3 py-2">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((r, i) => (
            <tr key={i} className="hover:bg-muted/40">
              {r.map((c, j) => (
                <td key={j} className="px-3 py-2">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
