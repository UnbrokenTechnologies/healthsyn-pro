import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PackageCheck, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { useOpenSession } from "@/hooks/useCounterSession";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState, ErrorState, LoadingRows, PermissionDenied } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { dt } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/report-delivery")({
  head: () => ({
    meta: [
      { title: "Report Delivery — MediCore" },
      { name: "description", content: "Hand over diagnostic reports with full receiver identity and audit trail." },
      { property: "og:title", content: "Report Delivery — MediCore" },
      { property: "og:description", content: "Who collected which report, when, and on whose behalf." },
    ],
  }),
  component: ReportDeliveryPage,
});

interface Target {
  id: string;
  report_number: string;
  patient: { full_name: string; patient_code: string; mobile: string } | null;
}

function ReportDeliveryPage() {
  const { branchId, can } = useSession();
  const { data: session } = useOpenSession();
  const qc = useQueryClient();

  const [target, setTarget] = useState<Target | null>(null);
  const [method, setMethod] = useState("hand");
  const [receivedBy, setReceivedBy] = useState("patient");
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("");
  const [phone, setPhone] = useState("");
  const [idType, setIdType] = useState("aadhaar");
  const [idNumber, setIdNumber] = useState("");
  const [remarks, setRemarks] = useState("");

  const pending = useQuery({
    queryKey: ["reports-ready", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("diagnostic_reports")
        .select("id, report_number, report_date, status, patient:patients(full_name, patient_code, mobile), service:services(service_name)")
        .eq("branch_id", branchId!)
        .in("status", ["report_ready", "report_approved"])
        .order("report_date", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const history = useQuery({
    queryKey: ["delivery-history", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report_delivery_logs")
        .select("*, patient:patients(full_name, patient_code), report:diagnostic_reports(report_number), employee:employees!delivered_by(full_name, employee_code)")
        .eq("branch_id", branchId!)
        .order("delivered_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });

  const deliver = useMutation({
    mutationFn: async () => {
      if (!target) throw new Error("Select a report");
      if (receivedBy === "other") {
        if (name.trim().length < 3) throw new Error("Enter the name of the person collecting the report");
        if (phone.trim().length < 10) throw new Error("Enter the collector's mobile number");
        if (relation.trim().length < 2) throw new Error("Enter their relation to the patient");
      }
      const { error } = await supabase.rpc("deliver_report", {
        _report: target.id,
        _method: method,
        _received_by_type: receivedBy,
        _receiver_name: receivedBy === "patient" ? (target.patient?.full_name ?? null) : name,
        _receiver_relation: receivedBy === "patient" ? "self" : relation,
        _receiver_phone: receivedBy === "patient" ? (target.patient?.mobile ?? null) : phone,
        _receiver_id_type: receivedBy === "other" ? idType : null,
        _receiver_id_number: receivedBy === "other" ? idNumber : null,
        _remarks: remarks || null,
        _counter: session?.counter_id ?? null,
      } as never);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Delivery recorded with receiver details");
      setTarget(null);
      setName("");
      setRelation("");
      setPhone("");
      setIdNumber("");
      setRemarks("");
      setReceivedBy("patient");
      void qc.invalidateQueries({ queryKey: ["reports-ready"] });
      void qc.invalidateQueries({ queryKey: ["delivery-history"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!can("report.deliver")) return <PermissionDenied permission="report.deliver" />;

  return (
    <>
      <PageHeader
        title="Report delivery"
        description="Every handover is recorded with who collected it, their relation and ID."
      />

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">Ready to deliver</TabsTrigger>
          <TabsTrigger value="history">Delivery history</TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          {pending.isLoading ? (
            <LoadingRows />
          ) : pending.error ? (
            <ErrorState error={pending.error} onRetry={() => void pending.refetch()} />
          ) : pending.data!.length === 0 ? (
            <EmptyState title="No reports awaiting collection" icon={<PackageCheck className="h-5 w-5" />} />
          ) : (
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {pending.data!.map((r) => (
                <li key={r.id} className="rounded-lg border bg-card p-4">
                  <p className="font-medium">{r.patient?.full_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {r.report_number} · {r.service?.service_name}
                  </p>
                  <p className="text-xs text-muted-foreground">{r.patient?.mobile}</p>
                  <Button size="sm" className="mt-3" onClick={() => setTarget(r as Target)}>
                    Record delivery
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="history">
          {history.isLoading ? (
            <LoadingRows />
          ) : history.data && history.data.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border bg-card">
              <table className="w-full min-w-[820px] text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Report</th>
                    <th className="px-3 py-2">Patient</th>
                    <th className="px-3 py-2">Collected by</th>
                    <th className="px-3 py-2">Relation</th>
                    <th className="px-3 py-2">Phone</th>
                    <th className="px-3 py-2">Handed over by</th>
                    <th className="px-3 py-2">When</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {history.data.map((h) => (
                    <tr key={h.id} className="hover:bg-muted/40">
                      <td className="px-3 py-2">{h.report?.report_number}</td>
                      <td className="px-3 py-2">{h.patient?.full_name}</td>
                      <td className="px-3 py-2">
                        {h.received_by_type === "patient" ? "Patient" : h.receiver_name}
                        {h.receiver_id_number ? (
                          <span className="block text-xs text-muted-foreground">
                            {h.receiver_id_type}: {h.receiver_id_number}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2">{h.receiver_relation ?? "—"}</td>
                      <td className="px-3 py-2">{h.receiver_phone ?? "—"}</td>
                      <td className="px-3 py-2">{h.employee?.full_name ?? "—"}</td>
                      <td className="px-3 py-2">{dt(h.delivered_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No deliveries recorded yet" />
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Record report delivery</DialogTitle>
          </DialogHeader>
          {target ? (
            <div className="space-y-3">
              <p className="rounded-md bg-muted/50 p-2 text-sm">
                {target.report_number} · {target.patient?.full_name} ({target.patient?.patient_code})
              </p>

              <div className="space-y-1.5">
                <Label>Delivery method</Label>
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["hand", "email", "whatsapp", "courier", "portal"].map((m) => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Who is collecting?</Label>
                <Select value={receivedBy} onValueChange={setReceivedBy}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="patient">The patient personally</SelectItem>
                    <SelectItem value="other">Someone else on their behalf</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {receivedBy === "other" ? (
                <div className="space-y-3 rounded-md border border-warning/40 bg-warning/5 p-3">
                  <p className="flex items-center gap-2 text-xs text-muted-foreground">
                    <ShieldCheck className="h-4 w-4" aria-hidden /> These details are stored permanently for audit.
                  </p>
                  <div className="space-y-1.5">
                    <Label htmlFor="rn">Full name</Label>
                    <Input id="rn" value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="rl">Relation to patient</Label>
                      <Input id="rl" placeholder="Son, spouse, driver…" value={relation} onChange={(e) => setRelation(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="rp">Mobile number</Label>
                      <Input id="rp" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>ID type</Label>
                      <Select value={idType} onValueChange={setIdType}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["aadhaar", "voter", "pan", "driving_licence", "other"].map((t) => (
                            <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="idn">ID number</Label>
                      <Input id="idn" value={idNumber} onChange={(e) => setIdNumber(e.target.value)} />
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="rm">Remarks</Label>
                <Textarea id="rm" rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button disabled={deliver.isPending} onClick={() => deliver.mutate()}>
              Confirm delivery
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
