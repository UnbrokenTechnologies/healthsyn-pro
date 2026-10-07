import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { PageHeader } from "@/components/common/PageHeader";
import { CenteredSpinner, PermissionDenied } from "@/components/common/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getDeviceId } from "@/lib/offline/db";
import { OrgEditDialog } from "@/components/settings/OrgEditDialog";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings — MediCore" },
      { name: "description", content: "Organisation profile, services catalogue, doctors and device registration." },
      { property: "og:title", content: "Settings — MediCore" },
      { property: "og:description", content: "Organisation, catalogue and device configuration." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { can, employee } = useSession();
  const roles = (employee?.roles ?? []).map((r) => r.name);
  const permissions = employee?.permissions ?? [];

  const data = useQuery({
    queryKey: ["settings"],
    queryFn: async () => {
      const [org, services, doctors, corporates, settings] = await Promise.all([
        supabase.from("organizations").select("*").limit(1).maybeSingle(),
        supabase.from("services").select("*, category:service_categories(name)").order("service_name"),
        supabase.from("doctors").select("*").order("full_name"),
        supabase.from("corporate_clients").select("*").order("company_name"),
        supabase.from("system_settings").select("*"),
      ]);
      return {
        org: org.data,
        services: services.data ?? [],
        doctors: doctors.data ?? [],
        corporates: corporates.data ?? [],
        settings: settings.data ?? [],
      };
    },
  });

  if (!can("settings.view")) return <PermissionDenied permission="settings.view" />;
  if (data.isLoading) return <CenteredSpinner label="Loading settings" />;
  const d = data.data!;

  return (
    <>
      <PageHeader title="Settings" description="Organisation profile, catalogue and this device." />

      <Tabs defaultValue="organisation">
        <TabsList className="flex w-full flex-wrap justify-start">
          <TabsTrigger value="organisation">Organisation</TabsTrigger>
          <TabsTrigger value="services">Services</TabsTrigger>
          <TabsTrigger value="doctors">Doctors</TabsTrigger>
          <TabsTrigger value="corporate">Corporate</TabsTrigger>
          <TabsTrigger value="device">My access & device</TabsTrigger>
        </TabsList>

        <TabsContent value="organisation">
          {can("settings.manage") && (
            <div className="mb-3 flex justify-end">
              <OrgEditDialog org={d.org} />
            </div>
          )}
          <dl className="grid gap-3 rounded-lg border bg-card p-4 text-sm sm:grid-cols-2">
            <Info label="Name" value={d.org?.name} />
            <Info label="Legal name" value={d.org?.legal_name} />
            <Info label="Phone" value={d.org?.phone} />
            <Info label="Email" value={d.org?.email} />
            <Info label="Website" value={d.org?.website} />
            <Info label="GSTIN" value={d.org?.gst_number} />
            <Info label="CIN" value={d.org?.cin_number} />
            <Info label="PAN" value={d.org?.pan_number} />
            <Info label="Currency" value={d.org?.currency} />
            <Info label="Address" value={[d.org?.address, d.org?.city, d.org?.state, d.org?.pincode].filter(Boolean).join(", ")} />
            <Info label="Invoice footer" value={d.org?.invoice_footer} />
          </dl>
        </TabsContent>

        <TabsContent value="services">
          <div className="overflow-x-auto rounded-lg border bg-card">
            <table className="w-full min-w-[700px] text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Service</th>
                  <th className="px-3 py-2">Category</th>
                  <th className="px-3 py-2 text-right">MRP</th>
                  <th className="px-3 py-2 text-right">Price</th>
                  <th className="px-3 py-2">Sample</th>
                  <th className="px-3 py-2">TAT</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {d.services.map((s) => (
                  <tr key={s.id}>
                    <td className="px-3 py-2">
                      {s.service_name}
                      <span className="block text-xs text-muted-foreground">{s.service_code}</span>
                    </td>
                    <td className="px-3 py-2">{s.category?.name ?? "—"}</td>
                    <td className="tabular px-3 py-2 text-right">{s.mrp}</td>
                    <td className="tabular px-3 py-2 text-right">{s.selling_price}</td>
                    <td className="px-3 py-2">{s.sample_required ? (s.sample_type ?? "yes") : "—"}</td>
                    <td className="px-3 py-2">{s.turnaround_hours ? `${s.turnaround_hours}h` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="doctors">
          <ul className="divide-y rounded-lg border bg-card">
            {d.doctors.map((doc) => (
              <li key={doc.id} className="px-4 py-3 text-sm">
                {doc.full_name}
                <span className="block text-xs text-muted-foreground">
                  {doc.specialization ?? "—"} · {doc.phone ?? "—"} · commission {doc.commission_percent ?? 0}%
                </span>
              </li>
            ))}
          </ul>
        </TabsContent>

        <TabsContent value="corporate">
          {d.corporates.length === 0 ? (
            <p className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">No corporate clients yet.</p>
          ) : (
            <ul className="divide-y rounded-lg border bg-card">
              {d.corporates.map((c) => (
                <li key={c.id} className="px-4 py-3 text-sm">
                  {c.company_name}
                  <span className="block text-xs text-muted-foreground">
                    {c.contact_person ?? "—"} · {c.phone ?? "—"} · {c.discount_percent ?? 0}% discount
                  </span>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="device">
          <div className="space-y-4">
            <dl className="grid gap-3 rounded-lg border bg-card p-4 text-sm sm:grid-cols-2">
              <Info label="Signed in as" value={employee?.full_name} />
              <Info label="Employee code" value={employee?.employee_code} />
              <Info label="Roles" value={roles.join(", ")} />
              <Info label="Discount limit" value={`${employee?.discount_limit ?? 0}%`} />
              <Info label="Device ID" value={getDeviceId()} />
            </dl>
            <div className="rounded-lg border bg-card p-4">
              <h2 className="mb-2 text-sm font-medium">Your permissions ({permissions.length})</h2>
              <ul className="flex flex-wrap gap-1.5">
                {permissions.map((p) => (
                  <li key={p} className="rounded-md border px-2 py-0.5 text-xs text-muted-foreground">
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </>
  );
}

function Info({ label, value }: { label: string; value?: string | null | undefined }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{value || "—"}</dd>
    </div>
  );
}
