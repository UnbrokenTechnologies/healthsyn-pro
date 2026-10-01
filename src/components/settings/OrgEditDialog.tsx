import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const FIELDS = [
  ["name", "Name"],
  ["legal_name", "Legal name"],
  ["phone", "Phone"],
  ["email", "Email"],
  ["website", "Website"],
  ["gst_number", "GSTIN"],
  ["registration_number", "Registration number"],
  ["currency", "Currency"],
] as const;

type Org = Record<string, unknown> & { id?: string };

export function OrgEditDialog({ org }: { org: Org | null | undefined }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});

  const onOpen = (o: boolean) => {
    setOpen(o);
    if (o) {
      const f: Record<string, string> = {};
      for (const k of [...FIELDS.map((x) => x[0]), "address", "invoice_footer", "terms"]) {
        f[k] = (org?.[k] as string | null) ?? "";
      }
      setForm(f);
    }
  };

  const save = async (): Promise<void> => {
    const name = form["name"]?.trim();
    if (!name) { toast.error("Name is required"); return; }
    setSaving(true);
    const payload: Record<string, string | null> = {};
    for (const [k, v] of Object.entries(form)) payload[k] = v.trim() === "" ? null : v.trim();
    payload["name"] = name;
    payload["currency"] = form["currency"]?.trim() || "INR";
    const q = org?.id
      ? supabase.from("organizations").update(payload as never).eq("id", org.id)
      : supabase.from("organizations").insert(payload as never);
    const { error } = await q;
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Organisation updated");
    qc.invalidateQueries({ queryKey: ["settings"] });
    setOpen(false);
  };

  const set = (k: string) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Dialog open={open} onOpenChange={onOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline"><Pencil className="mr-2 h-4 w-4" />Edit organisation</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>Edit organisation</DialogTitle></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          {FIELDS.map(([k, l]) => (
            <div key={k} className="space-y-1">
              <Label htmlFor={k}>{l}</Label>
              <Input id={k} value={form[k] ?? ""} onChange={set(k)} />
            </div>
          ))}
          {([["address", "Address"], ["invoice_footer", "Invoice footer"], ["terms", "Terms & conditions"]] as const).map(([k, l]) => (
            <div key={k} className="space-y-1 sm:col-span-2">
              <Label htmlFor={k}>{l}</Label>
              <Textarea id={k} rows={2} value={form[k] ?? ""} onChange={set(k)} />
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
