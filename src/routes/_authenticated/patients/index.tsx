import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search, UserPlus, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState, ErrorState, LoadingRows, PermissionDenied } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/common/StatusBadge";
import { dateOnly } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/patients/")({
  head: () => ({
    meta: [
      { title: "Patients — MediCore" },
      { name: "description", content: "Centralised patient directory with fast search by ID, name or mobile." },
      { property: "og:title", content: "Patients — MediCore" },
      { property: "og:description", content: "Search and manage the centralised patient database." },
    ],
  }),
  component: PatientsPage,
});

const PAGE_SIZE = 20;

function PatientsPage() {
  const { can } = useSession();
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(0);

  const query = useQuery({
    queryKey: ["patients", term, page],
    queryFn: async () => {
      let q = supabase
        .from("patients")
        .select("id, patient_code, full_name, gender, age, mobile, city, patient_type, created_at", { count: "exact" })
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
      if (term.trim().length >= 2) {
        const like = `%${term.trim()}%`;
        q = q.or(`full_name.ilike.${like},mobile.ilike.${like},patient_code.ilike.${like},email.ilike.${like}`);
      }
      const { data, error, count } = await q;
      if (error) throw error;
      return { rows: data, count: count ?? 0 };
    },
  });

  if (!can("patient.view")) return <PermissionDenied permission="patient.view" />;

  return (
    <>
      <PageHeader
        title="Patients"
        description="Search by patient ID, name, mobile or email."
        actions={
          can("patient.create") ? (
            <Button asChild>
              <Link to="/patients/new">
                <UserPlus className="mr-1.5 h-4 w-4" /> Register patient
              </Link>
            </Button>
          ) : undefined
        }
      />

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          className="pl-9"
          placeholder="Search patients…"
          value={term}
          onChange={(e) => {
            setTerm(e.target.value);
            setPage(0);
          }}
          aria-label="Search patients"
        />
      </div>

      {query.isLoading ? (
        <LoadingRows />
      ) : query.error ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : query.data!.rows.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No patients found"
          description={term ? "Try a different search term." : "Register the first patient to get started."}
          action={can("patient.create") ? <Button asChild><Link to="/patients/new">Register patient</Link></Button> : undefined}
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-lg border bg-card md:block">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Patient ID</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Age / Sex</th>
                  <th className="px-3 py-2">Mobile</th>
                  <th className="px-3 py-2">City</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {query.data!.rows.map((p) => (
                  <tr key={p.id} className="hover:bg-muted/40">
                    <td className="px-3 py-2 font-mono text-xs">
                      <Link to="/patients/$patientId" params={{ patientId: p.id }} className="text-primary hover:underline">
                        {p.patient_code}
                      </Link>
                    </td>
                    <td className="px-3 py-2 font-medium">{p.full_name}</td>
                    <td className="px-3 py-2">{p.age ?? "—"} / {p.gender ?? "—"}</td>
                    <td className="px-3 py-2">{p.mobile}</td>
                    <td className="px-3 py-2">{p.city ?? "—"}</td>
                    <td className="px-3 py-2 capitalize">{p.patient_type}</td>
                    <td className="px-3 py-2">{dateOnly(p.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-2 md:hidden">
            {query.data!.rows.map((p) => (
              <li key={p.id}>
                <Link
                  to="/patients/$patientId"
                  params={{ patientId: p.id }}
                  className="block rounded-lg border bg-card p-3 shadow-[var(--shadow-card)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{p.full_name}</span>
                    <StatusBadge status={p.patient_type} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {p.patient_code} · {p.mobile} · {p.age ?? "—"}/{p.gender ?? "—"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-center justify-between text-sm">
            <p className="text-muted-foreground">
              {query.data!.count} patients · page {page + 1}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={(page + 1) * PAGE_SIZE >= query.data!.count}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
