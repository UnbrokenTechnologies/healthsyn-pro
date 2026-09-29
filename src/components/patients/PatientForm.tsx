import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { OfflineDataService, getDeviceId } from "@/lib/offline/db";
import { SyncManager } from "@/lib/offline/sync";

export const patientSchema = z.object({
  full_name: z.string().min(2, "Enter the patient's full name"),
  mobile: z.string().regex(/^[0-9]{10}$/, "Enter a valid 10-digit mobile number"),
  gender: z.enum(["male", "female", "other"]),
  age: z.coerce.number().int().min(0).max(130).optional(),
  email: z.string().email("Enter a valid email").optional().or(z.literal("")),
  alternate_mobile: z.string().optional().or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
  city: z.string().optional().or(z.literal("")),
  state: z.string().optional().or(z.literal("")),
  pincode: z.string().optional().or(z.literal("")),
  blood_group: z.string().optional().or(z.literal("")),
  emergency_contact_name: z.string().optional().or(z.literal("")),
  emergency_contact: z.string().optional().or(z.literal("")),
  emergency_relation: z.string().optional().or(z.literal("")),
  patient_type: z.enum(["regular", "corporate", "insurance", "government", "vip"]),
  referral_doctor_id: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
});

export type PatientFormValues = z.input<typeof patientSchema>;

export function PatientForm({ onCreated }: { onCreated?: (patient: { id: string; full_name: string; patient_code: string; mobile: string }) => void }) {
  const { branchId, employee } = useSession();
  const qc = useQueryClient();

  const form = useForm<PatientFormValues>({
    resolver: zodResolver(patientSchema),
    defaultValues: { full_name: "", mobile: "", gender: "male", patient_type: "regular" },
  });

  const mobile = form.watch("mobile");

  const duplicates = useQuery({
    queryKey: ["patient-dupe", mobile],
    enabled: /^[0-9]{10}$/.test(mobile ?? ""),
    queryFn: async () => {
      const { data } = await supabase.from("patients").select("id, full_name, patient_code").eq("mobile", mobile!).limit(3);
      return data ?? [];
    },
  });

  const doctors = useQuery({
    queryKey: ["doctors"],
    queryFn: async () => (await supabase.from("doctors").select("id, full_name").eq("status", "active")).data ?? [],
  });

  useEffect(() => {
    SyncManager.start();
  }, []);

  const mutation = useMutation({
    mutationFn: async (values: PatientFormValues) => {
      const payload = { ...values, branch_id: branchId };
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        const localId = crypto.randomUUID();
        await OfflineDataService.saveLocal({
          local_uuid: localId,
          entity: "patients",
          label: `Patient registration — ${values.full_name}`,
          payload: {
            patient_code: `TMP-${localId.slice(0, 8).toUpperCase()}`,
            full_name: values.full_name,
            mobile: values.mobile,
            gender: values.gender,
            age: values.age ? Number(values.age) : null,
            email: values.email || null,
            address: values.address || null,
            city: values.city || null,
            patient_type: values.patient_type,
            branch_id: branchId,
            created_by: employee?.id ?? null,
          },
          created_at_local: new Date().toISOString(),
          created_by: employee?.id ?? null,
          device_id: getDeviceId(),
          branch_id: branchId,
          counter_id: null,
        });
        return { id: localId, patient_code: `TMP-${localId.slice(0, 8).toUpperCase()}`, offline: true };
      }

      const { data, error } = await supabase.rpc("register_patient", { _data: payload as never });
      if (error) throw error;
      return { ...(data as { id: string; patient_code: string }), offline: false };
    },
    onSuccess: (res, values) => {
      toast.success(res.offline ? "Saved offline — will sync automatically" : `Patient registered · ${res.patient_code}`);
      void qc.invalidateQueries({ queryKey: ["patients"] });
      form.reset({ full_name: "", mobile: "", gender: "male", patient_type: "regular" });
      onCreated?.({ id: res.id, patient_code: res.patient_code, full_name: values.full_name, mobile: values.mobile });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <form className="space-y-5" onSubmit={form.handleSubmit((v) => mutation.mutate(v))} noValidate>
      {duplicates.data && duplicates.data.length > 0 ? (
        <div className="flex gap-2 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0 text-warning-foreground" aria-hidden />
          <p>
            Possible duplicate: {duplicates.data.map((d) => `${d.full_name} (${d.patient_code})`).join(", ")} already use
            this mobile number.
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Full name" error={form.formState.errors.full_name?.message}>
          <Input {...form.register("full_name")} autoFocus />
        </Field>
        <Field label="Mobile" error={form.formState.errors.mobile?.message}>
          <Input inputMode="numeric" maxLength={10} {...form.register("mobile")} />
        </Field>
        <Field label="Alternate mobile">
          <Input {...form.register("alternate_mobile")} />
        </Field>
        <Field label="Gender">
          <Select value={form.watch("gender")} onValueChange={(v) => form.setValue("gender", v as "male")}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="male">Male</SelectItem>
              <SelectItem value="female">Female</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Age" error={form.formState.errors.age?.message}>
          <Input type="number" min="0" max="130" {...form.register("age")} />
        </Field>
        <Field label="Blood group">
          <Input {...form.register("blood_group")} placeholder="O+" />
        </Field>
        <Field label="Email" error={form.formState.errors.email?.message}>
          <Input type="email" {...form.register("email")} />
        </Field>
        <Field label="City">
          <Input {...form.register("city")} />
        </Field>
        <Field label="State">
          <Input {...form.register("state")} />
        </Field>
        <Field label="Pincode">
          <Input {...form.register("pincode")} />
        </Field>
        <Field label="Patient type">
          <Select value={form.watch("patient_type")} onValueChange={(v) => form.setValue("patient_type", v as "regular")}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="regular">Regular</SelectItem>
              <SelectItem value="corporate">Corporate</SelectItem>
              <SelectItem value="insurance">Insurance</SelectItem>
              <SelectItem value="government">Government scheme</SelectItem>
              <SelectItem value="vip">VIP</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Referring doctor">
          <Select value={form.watch("referral_doctor_id") || ""} onValueChange={(v) => form.setValue("referral_doctor_id", v)}>
            <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
            <SelectContent>
              {(doctors.data ?? []).map((d) => (
                <SelectItem key={d.id} value={d.id}>{d.full_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <Field label="Address">
        <Textarea {...form.register("address")} rows={2} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Emergency contact name">
          <Input {...form.register("emergency_contact_name")} />
        </Field>
        <Field label="Emergency contact number">
          <Input {...form.register("emergency_contact")} />
        </Field>
        <Field label="Relationship">
          <Input {...form.register("emergency_relation")} />
        </Field>
      </div>

      <Field label="Notes">
        <Textarea {...form.register("notes")} rows={2} />
      </Field>

      <Button type="submit" disabled={mutation.isPending}>
        Register patient
      </Button>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string | undefined; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
