import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Company = {
  id: string;
  name: string;
  legal_name: string | null;
  tagline: string | null;
  logo_url: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  country: string | null;
  phone: string | null;
  alternate_phone: string | null;
  email: string | null;
  website: string | null;
  gst_number: string | null;
  cin_number: string | null;
  pan_number: string | null;
  registration_number: string | null;
  bank_details: string | null;
  currency: string;
  invoice_footer: string | null;
  terms: string | null;
};

export function useCompany() {
  return useQuery({
    queryKey: ["company"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("organizations").select("*").limit(1).maybeSingle();
      if (error) throw error;
      return (data as unknown as Company | null) ?? null;
    },
  });
}
