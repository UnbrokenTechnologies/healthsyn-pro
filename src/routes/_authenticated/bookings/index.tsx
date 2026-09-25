import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarDays, PlusCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState, ErrorState, LoadingRows, PermissionDenied } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { dt, money } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/bookings/")({
  head: () => ({
    meta: [
      { title: "Bookings — MediCore" },
      { name: "description", content: "Appointments, walk-ins, check-in and queue tokens for the active branch." },
      { property: "og:title", content: "Bookings — MediCore" },
      { property: "og:description", content: "Manage appointments, walk-ins and patient check-in." },
    ],
  }),
  component: BookingsPage,
});

function BookingsPage() {
  const { branchId, can } = useSession();
  const qc = useQueryClient();
  const [status, setStatus] = useState("all");
  const [term, setTerm] = useState("");

  const query = useQuery({
    queryKey: ["bookings", branchId, status, term],
    enabled: !!branchId,
    queryFn: async () => {
      let q = supabase
        .from("bookings")
        .select("*, patient:patients(id, full_name, patient_code, mobile), doctor:doctors(full_name)")
        .eq("branch_id", branchId!)
        .order("created_at", { ascending: false })
        .limit(50);
      if (status !== "all") q = q.eq("status", status);
      if (term.trim().length >= 2) q = q.ilike("booking_number", `%${term.trim()}%`);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  const checkIn = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("bookings")
        .update({ status: "checked_in", checked_in_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Patient checked in");
      void qc.invalidateQueries({ queryKey: ["bookings"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!can("booking.view")) return <PermissionDenied permission="booking.view" />;

  return (
    <>
      <PageHeader
        title="Bookings"
        description="Appointments, walk-ins and the waiting queue."
        actions={
          can("booking.create") ? (
            <Button asChild>
              <Link to="/bookings/new">
                <PlusCircle className="mr-1.5 h-4 w-4" /> New booking
              </Link>
            </Button>
          ) : undefined
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <Input
          className="max-w-xs"
          placeholder="Search booking number…"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          aria-label="Search bookings"
        />
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-[180px]" aria-label="Filter status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {["all", "booked", "checked_in", "waiting", "in_progress", "completed", "cancelled", "no_show"].map((s) => (
              <SelectItem key={s} value={s}>
                {s === "all" ? "All statuses" : s.replace(/_/g, " ")}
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
        <EmptyState title="No bookings found" icon={<CalendarDays className="h-5 w-5" />} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {query.data!.map((b) => (
            <li key={b.id} className="rounded-lg border bg-card p-4 shadow-[var(--shadow-card)]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{b.patient?.full_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {b.patient?.patient_code} · {b.patient?.mobile}
                  </p>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <dl className="mt-3 space-y-1 text-xs text-muted-foreground">
                <p>{b.booking_number} · token {b.token_number ?? "—"}</p>
                <p>Created {dt(b.created_at)}</p>
                <p>Amount {money(b.total_amount)}</p>
                {b.doctor?.full_name ? <p>Referred by {b.doctor.full_name}</p> : null}
              </dl>
              <div className="mt-3 flex flex-wrap gap-2">
                {b.status === "booked" && can("booking.edit") ? (
                  <Button size="sm" variant="outline" onClick={() => checkIn.mutate(b.id)}>
                    Check in
                  </Button>
                ) : null}
                {can("billing.create") ? (
                  <Button asChild size="sm">
                    <Link to="/billing" search={{ bookingId: b.id }}>
                      Create bill
                    </Link>
                  </Button>
                ) : null}
                {b.patient ? (
                  <Button asChild size="sm" variant="ghost">
                    <Link to="/patients/$patientId" params={{ patientId: b.patient.id }}>
                      Profile
                    </Link>
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
