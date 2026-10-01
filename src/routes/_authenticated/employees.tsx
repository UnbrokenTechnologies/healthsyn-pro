import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState, ErrorState, LoadingRows, PermissionDenied } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/employees")({
  head: () => ({
    meta: [
      { title: "Employees & Roles — MediCore" },
      { name: "description", content: "Staff directory, role assignment, branch access and discount limits." },
      { property: "og:title", content: "Employees & Roles — MediCore" },
      { property: "og:description", content: "Manage staff, roles and branch-level access." },
    ],
  }),
  component: EmployeesPage,
});

function EmployeesPage() {
  const { can, employee } = useSession();
  const branches = employee?.branches ?? [];
  const qc = useQueryClient();
  const [editing, setEditing] = useState<string | null>(null);
  const [roleId, setRoleId] = useState("");
  const [limit, setLimit] = useState("0");
  const [branchId, setBranchId] = useState("");

  const employees = useQuery({
    queryKey: ["employees"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("employees")
        .select("*, branch:branches(branch_name), department:departments(name), employee_roles(role:roles(id, name, code))")
        .is("deleted_at", null)
        .order("full_name");
      if (error) throw error;
      return data;
    },
  });

  const roles = useQuery({
    queryKey: ["roles"],
    queryFn: async () => (await supabase.from("roles").select("id, name, code").order("name")).data ?? [],
  });

  const save = useMutation({
    mutationFn: async () => {
      if (!editing) return;
      const { error } = await supabase
        .from("employees")
        .update({
          discount_limit: Number(limit) || 0,
          branch_id: branchId || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", editing);
      if (error) throw error;

      if (roleId) {
        const { error: rerr } = await supabase
          .from("employee_roles")
          .upsert({ employee_id: editing, role_id: roleId }, { onConflict: "employee_id,role_id", ignoreDuplicates: true });
        if (rerr) throw rerr;
        const { error: derr } = await supabase
          .from("employee_roles")
          .delete()
          .eq("employee_id", editing)
          .neq("role_id", roleId);
        if (derr) throw derr;
      }
      if (branchId) {
        await supabase
          .from("employee_branch_access")
          .upsert({ employee_id: editing, branch_id: branchId, is_primary: true, access_level: "full" }, { onConflict: "employee_id,branch_id" });
      }
    },
    onSuccess: () => {
      toast.success("Employee updated");
      setEditing(null);
      void qc.invalidateQueries({ queryKey: ["employees"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!can("employee.view")) return <PermissionDenied permission="employee.view" />;

  return (
    <>
      <PageHeader title="Employees" description="Staff accounts, roles, branch access and discount authority." />

      {employees.isLoading ? (
        <LoadingRows />
      ) : employees.error ? (
        <ErrorState error={employees.error} onRetry={() => void employees.refetch()} />
      ) : employees.data!.length === 0 ? (
        <EmptyState title="No employees yet" icon={<Users className="h-5 w-5" />} />
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Employee</th>
                <th className="px-3 py-2">Role</th>
                <th className="px-3 py-2">Branch</th>
                <th className="px-3 py-2">Department</th>
                <th className="px-3 py-2 text-right">Discount limit</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {employees.data!.map((e) => (
                <tr key={e.id} className="hover:bg-muted/40">
                  <td className="px-3 py-2">
                    {e.full_name}
                    <span className="block text-xs text-muted-foreground">
                      {e.employee_code} · {e.email ?? e.phone ?? ""}
                    </span>
                  </td>
                  <td className="px-3 py-2">{e.employee_roles?.map((r) => r.role?.name).filter(Boolean).join(", ") || "—"}</td>
                  <td className="px-3 py-2">{e.branch?.branch_name ?? "—"}</td>
                  <td className="px-3 py-2">{e.department?.name ?? "—"}</td>
                  <td className="tabular px-3 py-2 text-right">{e.discount_limit}%</td>
                  <td className="px-3 py-2"><StatusBadge status={e.status} /></td>
                  <td className="px-3 py-2 text-right">
                    {can("employee.edit") ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditing(e.id);
                          setLimit(String(e.discount_limit));
                          setBranchId(e.branch_id ?? "");
                          setRoleId(e.employee_roles?.[0]?.role?.id ?? "");
                        }}
                      >
                        Manage
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage employee</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={roleId} onValueChange={setRoleId}>
                <SelectTrigger><SelectValue placeholder="Select role" /></SelectTrigger>
                <SelectContent>
                  {(roles.data ?? []).map((r) => (
                    <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Primary branch</Label>
              <Select value={branchId} onValueChange={setBranchId}>
                <SelectTrigger><SelectValue placeholder="Select branch" /></SelectTrigger>
                <SelectContent>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>{b.branch_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dl">Discount limit (%)</Label>
              <Input id="dl" type="number" min={0} max={100} value={limit} onChange={(e) => setLimit(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button disabled={save.isPending} onClick={() => save.mutate()}>
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
