import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/format";

export interface SelectedService {
  id: string;
  service_code: string;
  service_name: string;
  mrp: number;
  unit_price: number;
  quantity: number;
  discount: number;
}

export function ServicePicker({
  selected,
  onChange,
}: {
  selected: SelectedService[];
  onChange: (next: SelectedService[]) => void;
}) {
  const { branchId } = useSession();
  const [term, setTerm] = useState("");

  const services = useQuery({
    queryKey: ["services", branchId],
    queryFn: async () => {
      const [all, prices] = await Promise.all([
        supabase.from("services").select("id, service_code, service_name, mrp, selling_price").eq("status", "active").order("service_name"),
        branchId
          ? supabase.from("branch_service_prices").select("service_id, mrp, selling_price").eq("branch_id", branchId).eq("status", "active")
          : Promise.resolve({ data: [] as { service_id: string; mrp: number; selling_price: number }[] }),
      ]);
      const priceMap = new Map((prices.data ?? []).map((p) => [p.service_id, p]));
      return (all.data ?? []).map((s) => {
        const override = priceMap.get(s.id);
        return {
          id: s.id,
          service_code: s.service_code,
          service_name: s.service_name,
          mrp: Number(override?.mrp ?? s.mrp),
          selling_price: Number(override?.selling_price ?? s.selling_price),
        };
      });
    },
  });

  const filtered = (services.data ?? []).filter(
    (s) =>
      term.trim().length === 0 ||
      s.service_name.toLowerCase().includes(term.toLowerCase()) ||
      s.service_code.toLowerCase().includes(term.toLowerCase()),
  );

  const add = (s: { id: string; service_code: string; service_name: string; mrp: number; selling_price: number }) => {
    const existing = selected.find((x) => x.id === s.id);
    if (existing) {
      onChange(selected.map((x) => (x.id === s.id ? { ...x, quantity: x.quantity + 1 } : x)));
    } else {
      onChange([
        ...selected,
        { id: s.id, service_code: s.service_code, service_name: s.service_name, mrp: s.mrp, unit_price: s.selling_price, quantity: 1, discount: 0 },
      ]);
    }
  };

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input className="pl-9" placeholder="Search tests and services…" value={term} onChange={(e) => setTerm(e.target.value)} aria-label="Search services" />
      </div>
      <ul className="max-h-56 divide-y overflow-y-auto rounded-md border bg-card">
        {filtered.length === 0 ? (
          <li className="px-3 py-3 text-sm text-muted-foreground">No services match.</li>
        ) : (
          filtered.slice(0, 40).map((s) => (
            <li key={s.id} className="flex items-center justify-between px-3 py-2 text-sm">
              <div>
                <p className="font-medium">{s.service_name}</p>
                <p className="text-xs text-muted-foreground">
                  {s.service_code} · MRP {money(s.mrp)}
                </p>
              </div>
              <span className="flex items-center gap-2">
                <span className="tabular text-sm">{money(s.selling_price)}</span>
                <Button type="button" size="icon" variant="outline" aria-label={`Add ${s.service_name}`} onClick={() => add(s)}>
                  <Plus className="h-4 w-4" />
                </Button>
              </span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
