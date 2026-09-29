import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { PageHeader, MetricCard } from "@/components/common/PageHeader";
import { CenteredSpinner, ErrorState, PermissionDenied } from "@/components/common/states";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { money } from "@/lib/format";

const COLORS = ["var(--color-chart-1)", "var(--color-chart-2)", "var(--color-chart-3)", "var(--color-chart-4)", "var(--color-chart-5)"];

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics — MediCore" },
      { name: "description", content: "Revenue trends, payment mix, top services and branch performance." },
      { property: "og:title", content: "Analytics — MediCore" },
      { property: "og:description", content: "Revenue, service mix and branch comparison dashboards." },
    ],
  }),
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const { can, employee } = useSession();
  const branches = employee?.branches ?? [];
  const [days, setDays] = useState("30");

  const from = new Date(Date.now() - Number(days) * 86400000).toISOString();

  const query = useQuery({
    queryKey: ["analytics", days],
    queryFn: async () => {
      const [payments, invoices, items] = await Promise.all([
        supabase.from("payments").select("amount, payment_mode, received_at, branch_id").gte("received_at", from),
        supabase.from("invoices").select("net_amount, due_amount, invoice_date, branch_id").gte("invoice_date", from),
        supabase.from("invoice_items").select("description, net_amount, quantity"),
      ]);
      return { payments: payments.data ?? [], invoices: invoices.data ?? [], items: items.data ?? [] };
    },
  });

  if (!can("report.analytics") && !can("account.view")) return <PermissionDenied permission="report.analytics" />;
  if (query.isLoading) return <CenteredSpinner label="Crunching numbers" />;
  if (query.error) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;

  const d = query.data!;
  const revenue = d.invoices.reduce((s, i) => s + Number(i.net_amount), 0);
  const collected = d.payments.reduce((s, p) => s + Number(p.amount), 0);
  const due = d.invoices.reduce((s, i) => s + Number(i.due_amount), 0);

  const byDay = new Map<string, number>();
  d.payments.forEach((p) => {
    const k = String(p.received_at).slice(0, 10);
    byDay.set(k, (byDay.get(k) ?? 0) + Number(p.amount));
  });
  const trend = [...byDay.entries()].sort().map(([date, amount]) => ({ date: date.slice(5), amount }));

  const modeMap = new Map<string, number>();
  d.payments.forEach((p) => modeMap.set(p.payment_mode, (modeMap.get(p.payment_mode) ?? 0) + Number(p.amount)));
  const modes = [...modeMap.entries()].map(([name, value]) => ({ name, value }));

  const serviceMap = new Map<string, number>();
  d.items.forEach((i) => serviceMap.set(i.description, (serviceMap.get(i.description) ?? 0) + Number(i.net_amount)));
  const topServices = [...serviceMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, value]) => ({ name, value }));

  const branchMap = new Map<string, number>();
  d.invoices.forEach((i) => branchMap.set(i.branch_id, (branchMap.get(i.branch_id) ?? 0) + Number(i.net_amount)));
  const byBranch = [...branchMap.entries()].map(([id, value]) => ({
    name: branches.find((b) => b.id === id)?.branch_name ?? "Other",
    value,
  }));

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Revenue and operations trends across your visible branches."
        actions={
          <Select value={days} onValueChange={setDays}>
            <SelectTrigger className="w-[160px]" aria-label="Date range">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      <section className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Billed" value={money(revenue)} />
        <MetricCard label="Collected" value={money(collected)} tone="success" />
        <MetricCard label="Outstanding" value={money(due)} tone={due > 0 ? "danger" : "default"} />
        <MetricCard label="Invoices" value={String(d.invoices.length)} />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Collection trend">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="date" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip formatter={(v: number) => money(v)} />
              <Line type="monotone" dataKey="amount" stroke="var(--color-chart-1)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="Payment mix">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={modes} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90}>
                {modes.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Legend />
              <Tooltip formatter={(v: number) => money(v)} />
            </PieChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="Top services by revenue">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={topServices} layout="vertical" margin={{ left: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis type="number" fontSize={12} />
              <YAxis type="category" dataKey="name" width={130} fontSize={11} />
              <Tooltip formatter={(v: number) => money(v)} />
              <Bar dataKey="value" fill="var(--color-chart-2)" radius={4} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="Branch comparison">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={byBranch}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="name" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip formatter={(v: number) => money(v)} />
              <Bar dataKey="value" fill="var(--color-chart-3)" radius={4} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>
    </>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border bg-card p-4">
      <h2 className="mb-3 text-sm font-medium">{title}</h2>
      {children}
    </section>
  );
}
