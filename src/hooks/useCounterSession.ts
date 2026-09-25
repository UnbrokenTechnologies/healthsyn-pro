import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";

export interface SessionTotals {
  cash: number;
  upi: number;
  card: number;
  bank: number;
  other: number;
  total: number;
  refund: number;
  refund_cash: number;
  expense: number;
  expense_cash: number;
  transfer: number;
  bills: number;
  patients: number;
}

/** The employee's currently open counter session in the active branch. */
export function useOpenSession() {
  const { employee, branchId } = useSession();
  return useQuery({
    queryKey: ["open-session", employee?.id, branchId],
    enabled: !!employee?.id && !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("counter_sessions")
        .select("*, counter:billing_counters(id, counter_name, counter_code, invoice_prefix)")
        .eq("employee_id", employee!.id)
        .eq("branch_id", branchId!)
        .eq("status", "open")
        .order("opened_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useSessionTotals(sessionId: string | null | undefined) {
  return useQuery({
    queryKey: ["session-totals", sessionId],
    enabled: !!sessionId,
    refetchInterval: 30_000,
    queryFn: async (): Promise<SessionTotals> => {
      const { data, error } = await supabase.rpc("counter_session_totals", { _session: sessionId! });
      if (error) throw error;
      const raw = (data ?? {}) as Record<string, number | string>;
      const n = (k: string) => Number(raw[k] ?? 0);
      return {
        cash: n("cash"),
        upi: n("upi"),
        card: n("card"),
        bank: n("bank"),
        other: n("other"),
        total: n("total"),
        refund: n("refund"),
        refund_cash: n("refund_cash"),
        expense: n("expense"),
        expense_cash: n("expense_cash"),
        transfer: n("transfer"),
        bills: n("bills"),
        patients: n("patients"),
      };
    },
  });
}
