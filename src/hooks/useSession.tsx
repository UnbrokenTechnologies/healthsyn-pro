import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export interface BranchLite {
  id: string;
  branch_code: string;
  branch_name: string;
  city: string | null;
  invoice_prefix: string;
  currency: string;
}

export interface EmployeeProfile {
  id: string;
  employee_code: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  designation: string | null;
  discount_limit: number;
  status: string;
  branch_id: string | null;
  department_id: string | null;
  roles: { code: string; name: string }[];
  permissions: string[];
  branches: BranchLite[];
}

interface SessionContextValue {
  session: Session | null;
  loading: boolean;
  employee: EmployeeProfile | null;
  employeeLoading: boolean;
  refetchEmployee: () => void;
  can: (permission: string) => boolean;
  branchId: string | null;
  branch: BranchLite | null;
  setBranchId: (id: string) => void;
  counterId: string | null;
  setCounterId: (id: string | null) => void;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

const BRANCH_KEY = "medicore.branch_id";
const COUNTER_KEY = "medicore.counter_id";

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [branchId, setBranchIdState] = useState<string | null>(null);
  const [counterId, setCounterIdState] = useState<string | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setLoading(false);
    });
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    setBranchIdState(localStorage.getItem(BRANCH_KEY));
    setCounterIdState(localStorage.getItem(COUNTER_KEY));
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id ?? null;

  const employeeQuery = useQuery({
    queryKey: ["employee", userId],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async (): Promise<EmployeeProfile | null> => {
      // First sign-in claims the administrator account when none exists yet.
      await supabase.rpc("claim_account", { _full_name: null });

      const { data: emp, error } = await supabase
        .from("employees")
        .select("*")
        .eq("user_id", userId!)
        .maybeSingle();
      if (error) throw error;
      if (!emp) return null;

      const [{ data: roleRows }, { data: branchRows }] = await Promise.all([
        supabase
          .from("employee_roles")
          .select("role:roles(code, name, role_permissions(permission:permissions(code)))")
          .eq("employee_id", emp.id),
        supabase
          .from("employee_branch_access")
          .select("is_primary, branch:branches(id, branch_code, branch_name, city, invoice_prefix, currency)")
          .eq("employee_id", emp.id),
      ]);

      const roles: { code: string; name: string }[] = [];
      const permissions = new Set<string>();
      type RoleRow = {
        role: { code: string; name: string; role_permissions: { permission: { code: string } | null }[] } | null;
      };
      ((roleRows ?? []) as unknown as RoleRow[]).forEach((r) => {
        if (!r.role) return;
        roles.push({ code: r.role.code, name: r.role.name });
        r.role.role_permissions?.forEach((rp) => {
          if (rp.permission?.code) permissions.add(rp.permission.code);
        });
      });

      type BranchRow = { is_primary: boolean; branch: BranchLite | null };
      const branches = ((branchRows ?? []) as unknown as BranchRow[])
        .map((b) => b.branch)
        .filter((b): b is BranchLite => !!b)
        .sort((a, b) => a.branch_code.localeCompare(b.branch_code));

      return {
        id: emp.id,
        employee_code: emp.employee_code,
        full_name: emp.full_name,
        email: emp.email,
        phone: emp.phone,
        designation: emp.designation,
        discount_limit: Number(emp.discount_limit ?? 0),
        status: emp.status,
        branch_id: emp.branch_id,
        department_id: emp.department_id,
        roles,
        permissions: [...permissions],
        branches,
      };
    },
  });

  const employee = employeeQuery.data ?? null;

  // Default the active branch to the employee's primary authorised branch.
  useEffect(() => {
    if (!employee) return;
    const allowed = employee.branches.map((b) => b.id);
    if (!branchId || !allowed.includes(branchId)) {
      const next = employee.branch_id && allowed.includes(employee.branch_id) ? employee.branch_id : allowed[0];
      if (next) {
        localStorage.setItem(BRANCH_KEY, next);
        setBranchIdState(next);
      }
    }
  }, [employee, branchId]);

  const setBranchId = useCallback(
    (id: string) => {
      localStorage.setItem(BRANCH_KEY, id);
      localStorage.removeItem(COUNTER_KEY);
      setBranchIdState(id);
      setCounterIdState(null);
      void queryClient.invalidateQueries();
    },
    [queryClient],
  );

  const setCounterId = useCallback((id: string | null) => {
    if (id) localStorage.setItem(COUNTER_KEY, id);
    else localStorage.removeItem(COUNTER_KEY);
    setCounterIdState(id);
  }, []);

  const can = useCallback(
    (permission: string) => {
      if (!employee) return false;
      return employee.permissions.includes("*") || employee.permissions.includes(permission);
    },
    [employee],
  );

  const signOut = useCallback(async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    localStorage.removeItem(COUNTER_KEY);
  }, [queryClient]);

  const value = useMemo<SessionContextValue>(
    () => ({
      session,
      loading,
      employee,
      employeeLoading: employeeQuery.isLoading,
      refetchEmployee: () => void employeeQuery.refetch(),
      can,
      branchId,
      branch: employee?.branches.find((b) => b.id === branchId) ?? null,
      setBranchId,
      counterId,
      setCounterId,
      signOut,
    }),
    [session, loading, employee, employeeQuery, can, branchId, setBranchId, counterId, setCounterId, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside SessionProvider");
  return ctx;
}
