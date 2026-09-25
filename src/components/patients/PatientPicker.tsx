import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export interface PickedPatient {
  id: string;
  patient_code: string;
  full_name: string;
  mobile: string;
  age?: number | null;
  gender?: string | null;
}

export function PatientPicker({
  value,
  onChange,
}: {
  value: PickedPatient | null;
  onChange: (p: PickedPatient | null) => void;
}) {
  const [term, setTerm] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebounced(term), 250);
    return () => clearTimeout(t);
  }, [term]);

  const results = useQuery({
    queryKey: ["patient-picker", debounced],
    enabled: debounced.trim().length >= 2 && !value,
    queryFn: async () => {
      const like = `%${debounced.trim()}%`;
      const { data } = await supabase
        .from("patients")
        .select("id, patient_code, full_name, mobile, age, gender")
        .or(`full_name.ilike.${like},mobile.ilike.${like},patient_code.ilike.${like}`)
        .is("deleted_at", null)
        .limit(8);
      return data ?? [];
    },
  });

  const recent = useQuery({
    queryKey: ["patient-recent"],
    enabled: !value && debounced.trim().length < 2,
    queryFn: async () => {
      const { data } = await supabase
        .from("patients")
        .select("id, patient_code, full_name, mobile, age, gender")
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(5);
      return data ?? [];
    },
  });

  if (value) {
    return (
      <div className="flex items-center justify-between rounded-md border bg-muted/40 p-3 text-sm">
        <div>
          <p className="font-medium">{value.full_name}</p>
          <p className="text-xs text-muted-foreground">
            {value.patient_code} · {value.mobile} · {value.age ?? "—"}/{value.gender ?? "—"}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
          Change
        </Button>
      </div>
    );
  }

  const list = debounced.trim().length >= 2 ? (results.data ?? []) : (recent.data ?? []);

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          className="pl-9"
          placeholder="Search by phone, patient ID or name…"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          aria-label="Search patient"
        />
      </div>
      <ul className="divide-y rounded-md border bg-card">
        {list.length === 0 ? (
          <li className="px-3 py-3 text-sm text-muted-foreground">No matching patient.</li>
        ) : (
          list.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onChange(p)}
                className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm hover:bg-muted/50"
              >
                <span className="font-medium">{p.full_name}</span>
                <span className="text-xs text-muted-foreground">
                  {p.patient_code} · {p.mobile}
                </span>
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
