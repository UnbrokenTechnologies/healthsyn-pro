import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { endOfDay, startOfDay, subDays, format } from "date-fns";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ClipboardList, PlusCircle, Receipt, UserPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { useOpenSession, useSessionTotals } from "@/hooks/useCounterSession";
import { PageHeader, MetricCard } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingRows, ErrorState, EmptyState } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { money, timeOnly } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — MediCore" },
      { name: "description", content: "Live revenue, bookings, counter status and pending report delivery." },
      { property: "og:title", content: "Dashboard — MediCore" },
      { property: "og:description", content: "Live revenue, bookings and counter status across branches." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { branchId, branch, employee, can } = useSession();
  const { data: session } = useOpenSession();
  const { data: totals } = useSessionTotals(session?.id);

  const today = new Date();
  const from = startOfDay(today).toISOString();
  const to = endOfDay(today).toISOString();

  const overview = useQuery({
    queryKey: ["dashboard", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const [payments, invoices, bookings, patients, openSessions, reports, trend] = await Promise.all([
        supabase.from("payments").select("amount, payment_mode").eq("branch_id", branchId!).eq("status", "confirmed").gte("received_at", from).lte("received_at", to),
        supabase.from("invoices").select("net_amount, due_amount").eq("branch_id", branchId!).eq("status", "active").gte("invoice_date", from).lte("invoice_date", to),
        supabase.from("bookings").select("id, booking_number, status, token_number, created_at, patient:patients(full_name)").eq("branch_id", branchId!).gte("created_at", from).order("created_at", { ascending: false }).limit(8),
        supabase.from("patients").select("id", { count: "exact", head: true }).eq("branch_id", branchId!).gte("created_at", from),
        supabase.from("counter_sessions").select("id, opened_at, opening_cash, status, counter:billing_counters(counter_name), employee:employees!employee_id(full_name)").eq("branch_id", branchId!).in("status", ["open", "discrepancy"]).order("opened_at", { ascending: false }),
        supabase.from("diagnostic_reports").select("id", { count: "exact", head: true }).eq("branch_id", branchId!).in("status", ["report_ready", "report_approved"]),
        supabase.from("payments").select("amount, received_at").eq("branch_id", branchId!).eq("status", "confirmed").gte("received_at", startOfDay(subDays(today, 13)).toISOString()),
      ]);

      const pay = payments.data ?? [];
      const collected = pay.reduce((s, p) => s + Number(p.amount), 0);
      const byMode = new Map<string, number>();
      pay.forEach((p) => byMode.set(p.payment_mode, (byMode.get(p.payment_mode) ?? 0) + Number(p.amount)));

      const days = new Map<string, number>();
      for (let i = 13; i >= 0; i--) days.set(format(subDays(today, i), "dd MMM"), 0);
      (trend.data ?? []).forEach((p) => {
        const k = format(new Date(p.received_at), "dd MMM");
        if (days.has(k)) days.set(k, (days.get(k) ?? 0) + Number(p.amount));
      });

      return {
        collected,
        revenue: (invoices.data ?? []).reduce((s, i) => s + Number(i.net_amount), 0),
        due: (invoices.data ?? []).reduce((s, i) => s + Number(i.due_amount), 0),
        invoiceCount: invoices.data?.length ?? 0,
        bookings: bookings.data ?? [],
        patientsToday: patients.count ?? 0,
        openSessions: openSessions.data ?? [],
        reportsPending: reports.count ?? 0,
        modeData: [...byMode.entries()].map(([name, value]) => ({ name: name.replace("_", " "), value })),
        trend: [...days.entries()].map(([name, value]) => ({ name, value })),
      };
    },
  });

  const chartColors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

  return (
    <>
      <PageHeader
        title={`Good day, ${employee?.full_name.split(" ")[0] ?? "there"}`}
        description={`${branch?.branch_name ?? "Branch"} · ${format(today, "dd MMM yyyy")}`}
        actions={
          <>
            {can("patient.create") ? (
              <Button asChild variant="outline" size="sm">
                <Link to="/patients/new">
                  <UserPlus className="mr-1.5 h-4 w-4" /> New patient
                </Link>
              </Button>
            ) : null}
            {can("booking.create") ? (
              <Button asChild variant="outline" size="sm">
                <Link to="/bookings/new">
                  <PlusCircle className="mr-1.5 h-4 w-4" /> New booking
                </Link>
              </Button>
            ) : null}
            {can("billing.create") ? (
              <Button asChild size="sm">
                <Link to="/billing" search={{}}>
                  <Receipt className="mr-1.5 h-4 w-4" /> New bill
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <section className="mb-5 rounded-lg border bg-card p-4 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ClipboardList className="h-5 w-5 text-accent" aria-hidden />
            <div>
              <p className="text-sm font-medium">
                {session ? `${session.counter?.counter_name ?? "Counter"} — open since ${timeOnly(session.opened_at)}` : "No counter session open"}
              </p>
              <p className="text-xs text-muted-foreground">
                {session
                  ? `Opening cash ${money(session.opening_cash)} · Collected ${money(totals?.total ?? 0)} · Expected cash ${money(
                      Number(session.opening_cash) + (totals?.cash ?? 0) - (totals?.refund_cash ?? 0) - (totals?.expense_cash ?? 0) - (totals?.transfer ?? 0),
                    )}`
                  : "Open a counter session before accepting cash transactions."}
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant={session ? "outline" : "default"}>
            <Link to="/counters">{session ? "Manage counter" : "Open counter"}</Link>
          </Button>
        </div>
      </section>

      {overview.isLoading ? (
        <LoadingRows rows={4} />
      ) : overview.error ? (
        <ErrorState error={overview.error} onRetry={() => void overview.refetch()} />
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard label="Collected today" value={money(overview.data!.collected)} tone="success" />
            <MetricCard label="Billed today" value={money(overview.data!.revenue)} hint={`${overview.data!.invoiceCount} invoices`} />
            <MetricCard label="Outstanding due" value={money(overview.data!.due)} tone="danger" />
            <MetricCard label="Patients today" value={String(overview.data!.patientsToday)} hint={`${overview.data!.reportsPending} reports awaiting delivery`} />
          </section>

          <section className="mt-5 grid gap-4 lg:grid-cols-3">
            <div className="rounded-lg border bg-card p-4 shadow-[var(--shadow-card)] lg:col-span-2">
              <h2 className="mb-3 text-sm font-medium">Collection trend · last 14 days</h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={overview.data!.trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis fontSize={11} tickLine={false} axisLine={false} width={50} />
                    <Tooltip formatter={(v: number) => money(v)} />
                    <Line type="monotone" dataKey="value" stroke="var(--chart-1)" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border bg-card p-4 shadow-[var(--shadow-card)]">
              <h2 className="mb-3 text-sm font-medium">Payment mix today</h2>
              {overview.data!.modeData.length === 0 ? (
                <EmptyState title="No payments yet today" />
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={overview.data!.modeData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80}>
                        {overview.data!.modeData.map((_, i) => (
                          <Cell key={i} fill={chartColors[i % chartColors.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: number) => money(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </section>

          <section className="mt-5 grid gap-4 lg:grid-cols-2">
            <div className="rounded-lg border bg-card p-4 shadow-[var(--shadow-card)]">
              <h2 className="mb-3 text-sm font-medium">Open counters</h2>
              {overview.data!.openSessions.length === 0 ? (
                <EmptyState title="No counters currently open" />
              ) : (
                <ul className="divide-y">
                  {overview.data!.openSessions.map((s) => (
                    <li key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <p className="font-medium">{s.counter?.counter_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {s.employee?.full_name} · since {timeOnly(s.opened_at)}
                        </p>
                      </div>
                      <StatusBadge status={s.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-lg border bg-card p-4 shadow-[var(--shadow-card)]">
              <h2 className="mb-3 text-sm font-medium">Recent bookings</h2>
              {overview.data!.bookings.length === 0 ? (
                <EmptyState title="No bookings today yet" />
              ) : (
                <ul className="divide-y">
                  {overview.data!.bookings.map((b) => (
                    <li key={b.id} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <p className="font-medium">{b.patient?.full_name ?? "Patient"}</p>
                        <p className="text-xs text-muted-foreground">
                          {b.booking_number} · token {b.token_number ?? "—"}
                        </p>
                      </div>
                      <StatusBadge status={b.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="mt-5 rounded-lg border bg-card p-4 shadow-[var(--shadow-card)]">
            <h2 className="mb-3 text-sm font-medium">Payment mode comparison</h2>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview.data!.modeData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis fontSize={11} tickLine={false} axisLine={false} width={50} />
                  <Tooltip formatter={(v: number) => money(v)} />
                  <Bar dataKey="value" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}
    </>
  );
}
