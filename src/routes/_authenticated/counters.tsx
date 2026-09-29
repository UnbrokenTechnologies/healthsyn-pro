import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { useOpenSession, useSessionTotals } from "@/hooks/useCounterSession";
import { PageHeader, MetricCard } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState, ErrorState, LoadingRows, PermissionDenied } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { money, dt, timeOnly } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/counters")({
  head: () => ({
    meta: [
      { title: "Counters & Sessions — MediCore" },
      { name: "description", content: "Open and close billing counters with full cash reconciliation." },
      { property: "og:title", content: "Counters & Sessions — MediCore" },
      { property: "og:description", content: "Counter sessions, expected cash and discrepancy review." },
    ],
  }),
  component: CountersPage,
});

function CountersPage() {
  const { branchId, can, setCounterId } = useSession();
  const qc = useQueryClient();
  const { data: openSession, isLoading: sessionLoading } = useOpenSession();
  const { data: totals } = useSessionTotals(openSession?.id);

  const [openDialog, setOpenDialog] = useState(false);
  const [closeDialog, setCloseDialog] = useState(false);
  const [counter, setCounter] = useState<string>("");
  const [openingCash, setOpeningCash] = useState("0");
  const [openNote, setOpenNote] = useState("");
  const [physicalCash, setPhysicalCash] = useState("");
  const [closeNote, setCloseNote] = useState("");

  const counters = useQuery({
    queryKey: ["counters", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("billing_counters")
        .select("*")
        .eq("branch_id", branchId!)
        .eq("status", "active")
        .order("counter_code");
      if (error) throw error;
      return data;
    },
  });

  const sessions = useQuery({
    queryKey: ["counter-sessions", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("counter_sessions")
        .select("*, counter:billing_counters(counter_name), employee:employees!employee_id(full_name, employee_code)")
        .eq("branch_id", branchId!)
        .order("opened_at", { ascending: false })
        .limit(25);
      if (error) throw error;
      return data;
    },
  });

  const openMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("open_counter_session", {
        _counter: counter,
        _opening_cash: Number(openingCash || 0),
        _note: openNote || null,
      } as never);
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("Counter session opened");
      setCounterId(counter);
      setOpenDialog(false);
      setOpenNote("");
      void qc.invalidateQueries();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const expected =
    openSession && totals
      ? Number(openSession.opening_cash) + totals.cash - totals.refund_cash - totals.expense_cash - totals.transfer
      : 0;
  const difference = physicalCash === "" ? 0 : Number(physicalCash) - expected;

  const closeMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("close_counter_session", {
        _session: openSession!.id,
        _physical_cash: Number(physicalCash || 0),
        _note: closeNote || null,
      } as never);
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("Counter closed and reconciled");
      setCloseDialog(false);
      setPhysicalCash("");
      setCloseNote("");
      setCounterId(null);
      void qc.invalidateQueries();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!can("counter.open") && !can("counter.verify")) return <PermissionDenied permission="counter.open" />;

  return (
    <>
      <PageHeader
        title="Counters"
        description="Open a session before taking cash, and reconcile physical cash when closing."
        actions={
          openSession ? (
            <Button onClick={() => setCloseDialog(true)} variant="destructive">
              Close counter
            </Button>
          ) : (
            <Button onClick={() => setOpenDialog(true)} disabled={!can("counter.open")}>
              Open counter
            </Button>
          )
        }
      />

      {sessionLoading ? (
        <LoadingRows rows={2} />
      ) : openSession ? (
        <section className="mb-6 rounded-lg border bg-card p-4 shadow-[var(--shadow-card)]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-medium">{openSession.counter?.counter_name}</p>
              <p className="text-xs text-muted-foreground">Open since {timeOnly(openSession.opened_at)}</p>
            </div>
            <StatusBadge status="open" />
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard label="Opening cash" value={money(openSession.opening_cash)} />
            <MetricCard label="Cash collected" value={money(totals?.cash ?? 0)} tone="success" />
            <MetricCard label="UPI / Card" value={money((totals?.upi ?? 0) + (totals?.card ?? 0))} />
            <MetricCard label="Expected cash" value={money(expected)} hint={`${totals?.bills ?? 0} bills · ${totals?.patients ?? 0} patients`} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard label="Refunds" value={money(totals?.refund ?? 0)} tone="warning" />
            <MetricCard label="Expenses" value={money(totals?.expense ?? 0)} tone="warning" />
            <MetricCard label="Cash transferred" value={money(totals?.transfer ?? 0)} />
            <MetricCard label="Total collection" value={money(totals?.total ?? 0)} tone="success" />
          </div>
        </section>
      ) : (
        <EmptyState
          title="No open counter session"
          description="Your billing counter is currently closed. Open a counter session before accepting cash transactions."
          action={
            can("counter.open") ? <Button onClick={() => setOpenDialog(true)}>Open counter</Button> : undefined
          }
        />
      )}

      <h2 className="mb-3 mt-8 text-sm font-medium">Recent sessions</h2>
      {sessions.isLoading ? (
        <LoadingRows />
      ) : sessions.error ? (
        <ErrorState error={sessions.error} onRetry={() => void sessions.refetch()} />
      ) : sessions.data!.length === 0 ? (
        <EmptyState title="No counter sessions yet" />
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Counter</th>
                <th className="px-3 py-2">Employee</th>
                <th className="px-3 py-2">Opened</th>
                <th className="px-3 py-2">Closed</th>
                <th className="px-3 py-2 text-right">Collection</th>
                <th className="px-3 py-2 text-right">Difference</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {sessions.data!.map((s) => (
                <tr key={s.id} className="hover:bg-muted/40">
                  <td className="px-3 py-2">{s.counter?.counter_name}</td>
                  <td className="px-3 py-2">{s.employee?.full_name}</td>
                  <td className="px-3 py-2">{dt(s.opened_at)}</td>
                  <td className="px-3 py-2">{s.closed_at ? dt(s.closed_at) : "—"}</td>
                  <td className="tabular px-3 py-2 text-right">{money(s.total_collection)}</td>
                  <td
                    className={`tabular px-3 py-2 text-right ${Number(s.cash_difference ?? 0) < 0 ? "text-destructive" : Number(s.cash_difference ?? 0) > 0 ? "text-warning-foreground" : ""}`}
                  >
                    {s.closed_at ? money(s.cash_difference ?? 0) : "—"}
                  </td>
                  <td className="px-3 py-2">
                    <StatusBadge status={s.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Open counter session</DialogTitle>
            <DialogDescription>Cash billing is blocked until a session is open at your counter.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Counter</Label>
              <Select value={counter} onValueChange={setCounter}>
                <SelectTrigger>
                  <SelectValue placeholder="Select counter" />
                </SelectTrigger>
                <SelectContent>
                  {(counters.data ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.counter_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="opening">Opening cash</Label>
              <Input id="opening" type="number" min="0" value={openingCash} onChange={(e) => setOpeningCash(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="opennote">Opening note</Label>
              <Textarea id="opennote" value={openNote} onChange={(e) => setOpenNote(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDialog(false)}>
              Cancel
            </Button>
            <Button disabled={!counter || openMutation.isPending} onClick={() => openMutation.mutate()}>
              Open counter
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={closeDialog} onOpenChange={setCloseDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Close counter &amp; reconcile</DialogTitle>
            <DialogDescription>
              Once closed you cannot bill cash under this session — a new session will be required.
            </DialogDescription>
          </DialogHeader>
          <dl className="space-y-1.5 rounded-md border bg-muted/40 p-3 text-sm">
            <Row label="Opening cash" value={money(openSession?.opening_cash ?? 0)} />
            <Row label="Cash collection" value={money(totals?.cash ?? 0)} />
            <Row label="Cash refunds" value={`- ${money(totals?.refund_cash ?? 0)}`} />
            <Row label="Cash expenses" value={`- ${money(totals?.expense_cash ?? 0)}`} />
            <Row label="Cash transferred" value={`- ${money(totals?.transfer ?? 0)}`} />
            <Row label="Expected cash" value={money(expected)} strong />
          </dl>
          <div className="space-y-1.5">
            <Label htmlFor="physical">Physical cash counted</Label>
            <Input id="physical" type="number" min="0" value={physicalCash} onChange={(e) => setPhysicalCash(e.target.value)} />
          </div>
          {physicalCash !== "" ? (
            <p className={`text-sm font-medium ${difference === 0 ? "text-success" : difference < 0 ? "text-destructive" : "text-warning-foreground"}`}>
              {difference === 0 ? "Balanced" : difference < 0 ? `Shortage ${money(Math.abs(difference))}` : `Excess ${money(difference)}`}
            </p>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="closenote">Closing remarks {difference !== 0 ? "(required)" : ""}</Label>
            <Textarea id="closenote" value={closeNote} onChange={(e) => setCloseNote(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCloseDialog(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={physicalCash === "" || closeMutation.isPending || (difference !== 0 && closeNote.trim() === "")}
              onClick={() => closeMutation.mutate()}
            >
              Close counter
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between ${strong ? "border-t pt-1.5 font-medium" : ""}`}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular">{value}</dd>
    </div>
  );
}
