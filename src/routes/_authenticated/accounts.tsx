import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Banknote } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { useOpenSession } from "@/hooks/useCounterSession";
import { PageHeader, MetricCard } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState, ErrorState, LoadingRows, PermissionDenied } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { dt, dateOnly, money } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/accounts")({
  head: () => ({
    meta: [
      { title: "Accounts — MediCore" },
      { name: "description", content: "Counter-wise and branch-wise collection, expenses and cash transfers." },
      { property: "og:title", content: "Accounts — MediCore" },
      { property: "og:description", content: "Daily collection summary, expenses and cash handover records." },
    ],
  }),
  component: AccountsPage,
});

function AccountsPage() {
  const { branchId, can, employee } = useSession();
  const { data: session } = useOpenSession();
  const qc = useQueryClient();

  const [expAmount, setExpAmount] = useState("");
  const [expCategory, setExpCategory] = useState("stationery");
  const [expMode, setExpMode] = useState("cash");
  const [expNote, setExpNote] = useState("");
  const [expOpen, setExpOpen] = useState(false);

  const [trAmount, setTrAmount] = useState("");
  const [trDest, setTrDest] = useState("bank");
  const [trRef, setTrRef] = useState("");
  const [trOpen, setTrOpen] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  const summary = useQuery({
    queryKey: ["accounts-summary", branchId, today],
    enabled: !!branchId,
    queryFn: async () => {
      const [payments, refunds, expenses, transfers, sessions] = await Promise.all([
        supabase.from("payments").select("amount, payment_mode, counter_id").eq("branch_id", branchId!).gte("received_at", `${today}T00:00:00Z`),
        supabase.from("refunds").select("refund_amount").eq("branch_id", branchId!).gte("created_at", `${today}T00:00:00Z`),
        supabase.from("expenses").select("*, employee:employees!employee_id(full_name)").eq("branch_id", branchId!).eq("expense_date", today).order("created_at", { ascending: false }),
        supabase.from("cash_transfers").select("*").eq("branch_id", branchId!).gte("transferred_at", `${today}T00:00:00Z`).order("transferred_at", { ascending: false }),
        supabase.from("counter_sessions").select("*, counter:billing_counters(counter_name)").eq("branch_id", branchId!).gte("opened_at", `${today}T00:00:00Z`).order("opened_at", { ascending: false }),
      ]);
      const pays = payments.data ?? [];
      const byMode = (m: string) => pays.filter((p) => p.payment_mode === m).reduce((s, p) => s + Number(p.amount), 0);
      return {
        total: pays.reduce((s, p) => s + Number(p.amount), 0),
        cash: byMode("cash"),
        upi: byMode("upi"),
        card: byMode("card"),
        refunds: (refunds.data ?? []).reduce((s, r) => s + Number(r.refund_amount), 0),
        expenses: expenses.data ?? [],
        transfers: transfers.data ?? [],
        sessions: sessions.data ?? [],
      };
    },
  });

  const addExpense = useMutation({
    mutationFn: async () => {
      if (Number(expAmount) <= 0) throw new Error("Enter a valid amount");
      if (expNote.trim().length < 3) throw new Error("Add a short description");
      const { error } = await supabase.from("expenses").insert({
        expense_number: `EXP-${Date.now().toString().slice(-8)}`,
        branch_id: branchId!,
        counter_id: session?.counter_id ?? null,
        counter_session_id: session?.id ?? null,
        category: expCategory,
        amount: Number(expAmount),
        payment_mode: expMode,
        description: expNote,
        expense_date: today,
        employee_id: employee?.id ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Expense recorded");
      setExpOpen(false);
      setExpAmount("");
      setExpNote("");
      void qc.invalidateQueries({ queryKey: ["accounts-summary"] });
      void qc.invalidateQueries({ queryKey: ["session-totals"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addTransfer = useMutation({
    mutationFn: async () => {
      if (Number(trAmount) <= 0) throw new Error("Enter a valid amount");
      const { error } = await supabase.from("cash_transfers").insert({
        branch_id: branchId!,
        counter_id: session?.counter_id ?? null,
        counter_session_id: session?.id ?? null,
        amount: Number(trAmount),
        destination: trDest,
        transferred_by: employee?.id ?? null,
        reference: trRef || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Cash transfer recorded");
      setTrOpen(false);
      setTrAmount("");
      setTrRef("");
      void qc.invalidateQueries({ queryKey: ["accounts-summary"] });
      void qc.invalidateQueries({ queryKey: ["session-totals"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!can("account.view")) return <PermissionDenied permission="account.view" />;

  const d = summary.data;

  return (
    <>
      <PageHeader
        title="Accounts"
        description={`Collection, expenses and cash movement for ${dateOnly(today)}.`}
        actions={
          <div className="flex flex-wrap gap-2">
            {can("expense.create") ? (
              <Dialog open={expOpen} onOpenChange={setExpOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline">Add expense</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Record an expense</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="ea">Amount</Label>
                      <Input id="ea" type="number" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Category</Label>
                      <Select value={expCategory} onValueChange={setExpCategory}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["stationery", "consumables", "maintenance", "travel", "utilities", "salary_advance", "other"].map((c) => (
                            <SelectItem key={c} value={c}>{c.replace(/_/g, " ")}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Paid by</Label>
                      <Select value={expMode} onValueChange={setExpMode}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["cash", "card", "upi", "bank"].map((m) => (
                            <SelectItem key={m} value={m}>{m}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="en">Description</Label>
                      <Textarea id="en" rows={2} value={expNote} onChange={(e) => setExpNote(e.target.value)} />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button disabled={addExpense.isPending} onClick={() => addExpense.mutate()}>
                      Save expense
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            ) : null}

            {can("account.transfer") ? (
              <Dialog open={trOpen} onOpenChange={setTrOpen}>
                <DialogTrigger asChild>
                  <Button>Hand over cash</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Cash handover</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="ta">Amount</Label>
                      <Input id="ta" type="number" value={trAmount} onChange={(e) => setTrAmount(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Destination</Label>
                      <Select value={trDest} onValueChange={setTrDest}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["bank", "head_office", "branch_safe", "manager"].map((x) => (
                            <SelectItem key={x} value={x}>{x.replace(/_/g, " ")}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="tr">Reference / slip number</Label>
                      <Input id="tr" value={trRef} onChange={(e) => setTrRef(e.target.value)} />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button disabled={addTransfer.isPending} onClick={() => addTransfer.mutate()}>
                      Record handover
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            ) : null}
          </div>
        }
      />

      {summary.isLoading ? (
        <LoadingRows />
      ) : summary.error ? (
        <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
      ) : (
        <>
          <section className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
            <MetricCard label="Collection today" value={money(d!.total)} tone="success" />
            <MetricCard label="Cash" value={money(d!.cash)} />
            <MetricCard label="UPI" value={money(d!.upi)} />
            <MetricCard label="Card" value={money(d!.card)} />
            <MetricCard label="Refunds" value={money(d!.refunds)} tone={d!.refunds > 0 ? "danger" : "default"} />
          </section>

          <Tabs defaultValue="counters">
            <TabsList>
              <TabsTrigger value="counters">Counter sessions</TabsTrigger>
              <TabsTrigger value="expenses">Expenses</TabsTrigger>
              <TabsTrigger value="transfers">Cash handovers</TabsTrigger>
            </TabsList>

            <TabsContent value="counters">
              {d!.sessions.length === 0 ? (
                <EmptyState title="No counter opened today" icon={<Banknote className="h-5 w-5" />} />
              ) : (
                <div className="overflow-x-auto rounded-lg border bg-card">
                  <table className="w-full min-w-[760px] text-sm">
                    <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2">Counter</th>
                        <th className="px-3 py-2">Opened</th>
                        <th className="px-3 py-2">Closed</th>
                        <th className="px-3 py-2 text-right">Collection</th>
                        <th className="px-3 py-2 text-right">Difference</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {d!.sessions.map((s) => (
                        <tr key={s.id} className="hover:bg-muted/40">
                          <td className="px-3 py-2">{s.counter?.counter_name}</td>
                          <td className="px-3 py-2">{dt(s.opened_at)}</td>
                          <td className="px-3 py-2">{s.closed_at ? dt(s.closed_at) : "—"}</td>
                          <td className="tabular px-3 py-2 text-right">{money(s.total_collection)}</td>
                          <td className={`tabular px-3 py-2 text-right ${Number(s.cash_difference) !== 0 ? "text-destructive" : ""}`}>
                            {s.closed_at ? money(s.cash_difference) : "—"}
                          </td>
                          <td className="px-3 py-2"><StatusBadge status={s.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </TabsContent>

            <TabsContent value="expenses">
              {d!.expenses.length === 0 ? (
                <EmptyState title="No expense recorded today" />
              ) : (
                <ul className="divide-y rounded-lg border bg-card">
                  {d!.expenses.map((e) => (
                    <li key={e.id} className="flex items-center justify-between px-4 py-3 text-sm">
                      <span>
                        {e.category.replace(/_/g, " ")} — {e.description}
                        <span className="block text-xs text-muted-foreground">
                          {e.payment_mode} · {e.employee?.full_name ?? ""} · {dt(e.created_at)}
                        </span>
                      </span>
                      <span className="tabular font-medium">{money(e.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>

            <TabsContent value="transfers">
              {d!.transfers.length === 0 ? (
                <EmptyState title="No cash handed over today" />
              ) : (
                <ul className="divide-y rounded-lg border bg-card">
                  {d!.transfers.map((t) => (
                    <li key={t.id} className="flex items-center justify-between px-4 py-3 text-sm">
                      <span>
                        To {t.destination.replace(/_/g, " ")}
                        <span className="block text-xs text-muted-foreground">
                          {dt(t.transferred_at)} {t.reference ? `· ${t.reference}` : ""}
                        </span>
                      </span>
                      <span className="tabular font-medium">{money(t.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>
          </Tabs>
        </>
      )}
    </>
  );
}
