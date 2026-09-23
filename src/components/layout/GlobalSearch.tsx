import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";

function useDebounced(value: string, delay = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

export function GlobalSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [term, setTerm] = useState("");
  const q = useDebounced(term);
  const navigate = useNavigate();
  const { branchId } = useSession();

  const { data } = useQuery({
    queryKey: ["global-search", q, branchId],
    enabled: open && q.trim().length >= 2,
    queryFn: async () => {
      const like = `%${q.trim()}%`;
      const [patients, bookings, invoices] = await Promise.all([
        supabase
          .from("patients")
          .select("id, patient_code, full_name, mobile")
          .or(`full_name.ilike.${like},mobile.ilike.${like},patient_code.ilike.${like}`)
          .is("deleted_at", null)
          .limit(6),
        supabase.from("bookings").select("id, booking_number, status").ilike("booking_number", like).limit(5),
        supabase.from("invoices").select("id, invoice_number, net_amount").ilike("invoice_number", like).limit(5),
      ]);
      return {
        patients: patients.data ?? [],
        bookings: bookings.data ?? [],
        invoices: invoices.data ?? [],
      };
    },
  });

  const go = (to: string) => {
    onOpenChange(false);
    setTerm("");
    void navigate({ to });
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        placeholder="Search patient ID, name, phone, booking or invoice number…"
        value={term}
        onValueChange={setTerm}
      />
      <CommandList>
        <CommandEmpty>{q.length < 2 ? "Type at least 2 characters." : "No matching records."}</CommandEmpty>
        {data?.patients.length ? (
          <CommandGroup heading="Patients">
            {data.patients.map((p) => (
              <CommandItem key={p.id} value={`p-${p.id}`} onSelect={() => go(`/patients/${p.id}`)}>
                <span className="font-medium">{p.full_name}</span>
                <span className="ml-2 text-xs text-muted-foreground">
                  {p.patient_code} · {p.mobile}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {data?.bookings.length ? (
          <CommandGroup heading="Bookings">
            {data.bookings.map((b) => (
              <CommandItem key={b.id} value={`b-${b.id}`} onSelect={() => go("/bookings")}>
                {b.booking_number}
                <span className="ml-2 text-xs text-muted-foreground">{b.status}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {data?.invoices.length ? (
          <CommandGroup heading="Invoices">
            {data.invoices.map((i) => (
              <CommandItem key={i.id} value={`i-${i.id}`} onSelect={() => go(`/invoices/${i.id}`)}>
                {i.invoice_number}
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
      </CommandList>
    </CommandDialog>
  );
}
