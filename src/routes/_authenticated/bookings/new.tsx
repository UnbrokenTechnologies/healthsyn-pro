import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { useOpenSession } from "@/hooks/useCounterSession";
import { PageHeader } from "@/components/common/PageHeader";
import { PermissionDenied } from "@/components/common/states";
import { PatientPicker, type PickedPatient } from "@/components/patients/PatientPicker";
import { ServicePicker, type SelectedService } from "@/components/billing/ServicePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { money } from "@/lib/format";
import { OfflineDataService, getDeviceId } from "@/lib/offline/db";

export const Route = createFileRoute("/_authenticated/bookings/new")({
  head: () => ({
    meta: [
      { title: "New Booking — MediCore" },
      { name: "description", content: "Create a walk-in, appointment, home collection or corporate booking." },
      { property: "og:title", content: "New Booking — MediCore" },
      { property: "og:description", content: "Create a booking with services and appointment slot." },
    ],
  }),
  component: NewBooking,
});

function NewBooking() {
  const { branchId, can, employee } = useSession();
  const { data: session } = useOpenSession();
  const navigate = useNavigate();

  const [patient, setPatient] = useState<PickedPatient | null>(null);
  const [services, setServices] = useState<SelectedService[]>([]);
  const [type, setType] = useState("walk_in");
  const [doctorId, setDoctorId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [remarks, setRemarks] = useState("");

  const doctors = useQuery({
    queryKey: ["doctors"],
    queryFn: async () => (await supabase.from("doctors").select("id, full_name").eq("status", "active")).data ?? [],
  });
  const departments = useQuery({
    queryKey: ["departments", branchId],
    enabled: !!branchId,
    queryFn: async () => (await supabase.from("departments").select("id, name").eq("branch_id", branchId!)).data ?? [],
  });

  const total = services.reduce((s, x) => s + x.unit_price * x.quantity, 0);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!patient) throw new Error("Select a patient first");
      if (services.length === 0) throw new Error("Add at least one service");

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        const localId = crypto.randomUUID();
        await OfflineDataService.saveLocal({
          local_uuid: localId,
          entity: "bookings",
          label: `Booking — ${patient.full_name}`,
          payload: {
            booking_number: `TMP-${localId.slice(0, 8).toUpperCase()}`,
            patient_id: patient.id,
            branch_id: branchId,
            booking_type: type,
            booking_source: "counter",
            remarks,
            total_amount: total,
            created_by: employee?.id ?? null,
          },
          created_at_local: new Date().toISOString(),
          created_by: employee?.id ?? null,
          device_id: getDeviceId(),
          branch_id: branchId,
          counter_id: session?.counter_id ?? null,
        });
        return { booking_number: "queued offline" };
      }

      const { data, error } = await supabase.rpc("create_booking", {
        _data: {
          patient_id: patient.id,
          branch_id: branchId,
          department_id: departmentId || null,
          counter_id: session?.counter_id ?? null,
          counter_session_id: session?.id ?? null,
          appointment_date: date || null,
          appointment_time: time || null,
          booking_type: type,
          booking_source: "counter",
          doctor_id: doctorId || null,
          remarks,
        } as never,
        _items: services.map((s) => ({ service_id: s.id, quantity: s.quantity, unit_price: s.unit_price })) as never,
      });
      if (error) throw error;
      return data as { id: string; booking_number: string };
    },
    onSuccess: (res) => {
      toast.success(`Booking created · ${res.booking_number}`);
      void navigate({ to: "/bookings" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!can("booking.create")) return <PermissionDenied permission="booking.create" />;

  return (
    <>
      <PageHeader title="New booking" description="Select the patient, add services and confirm the slot." />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <section className="rounded-lg border bg-card p-4">
            <h2 className="mb-3 text-sm font-medium">Patient</h2>
            <PatientPicker value={patient} onChange={setPatient} />
          </section>

          <section className="rounded-lg border bg-card p-4">
            <h2 className="mb-3 text-sm font-medium">Services</h2>
            <ServicePicker selected={services} onChange={setServices} />
            {services.length > 0 ? (
              <ul className="mt-3 divide-y text-sm">
                {services.map((s) => (
                  <li key={s.id} className="flex items-center justify-between py-2">
                    <span>
                      {s.service_name} × {s.quantity}
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="tabular">{money(s.unit_price * s.quantity)}</span>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Remove ${s.service_name}`}
                        onClick={() => setServices((prev) => prev.filter((x) => x.id !== s.id))}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        </div>

        <aside className="space-y-4 rounded-lg border bg-card p-4">
          <div className="space-y-1.5">
            <Label>Booking type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["walk_in", "appointment", "home_collection", "corporate", "emergency"].map((t) => (
                  <SelectItem key={t} value={t}>
                    {t.replace(/_/g, " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Department</Label>
            <Select value={departmentId} onValueChange={setDepartmentId}>
              <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
              <SelectContent>
                {(departments.data ?? []).map((d) => (
                  <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Referring doctor</Label>
            <Select value={doctorId} onValueChange={setDoctorId}>
              <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
              <SelectContent>
                {(doctors.data ?? []).map((d) => (
                  <SelectItem key={d.id} value={d.id}>{d.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="d">Appointment date</Label>
              <Input id="d" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t">Time</Label>
              <Input id="t" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="r">Remarks</Label>
            <Textarea id="r" value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={2} />
          </div>
          <div className="flex items-center justify-between border-t pt-3 text-sm font-medium">
            <span>Estimated total</span>
            <span className="tabular">{money(total)}</span>
          </div>
          <Button className="w-full" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
            Create booking
          </Button>
        </aside>
      </div>
    </>
  );
}
