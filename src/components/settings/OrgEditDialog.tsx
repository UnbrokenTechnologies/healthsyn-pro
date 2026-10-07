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
  ["name", "Company name"],
  ["legal_name", "Legal name"],
  ["tagline", "Tagline"],
  ["cin_number", "CIN"],
  ["pan_number", "PAN"],
  ["phone", "Phone"],
  ["alternate_phone", "Alternate phone"],
  ["email", "Email"],
  ["website", "Website"],
  ["gst_number", "GSTIN"],
  ["registration_number", "Registration number"],
  ["city", "City"],
  ["state", "State"],
  ["pincode", "PIN code"],
  ["country", "Country"],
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
      for (const k of [...FIELDS.map((x) => x[0]), "address", "bank_details", "invoice_footer", "terms", "logo_url"]) {
        f[k] = (org?.[k] as string | null) ?? "";
      }
      setForm(f);
    }
  };

  const save = async () => {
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
    qc.invalidateQueries({ queryKey: ["company"] });
    setOpen(false);
  };

  const onLogo = (e: { target: HTMLInputElement }) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 300 * 1024) { toast.error("Logo must be under 300 KB"); return; }
    const r = new FileReader();
    r.onload = () => setForm((f) => ({ ...f, logo_url: String(r.result) }));
    r.readAsDataURL(file);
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
          <div className="flex items-center gap-3 sm:col-span-2">
            {form["logo_url"] ? <img src={form["logo_url"]} alt="Logo" className="h-14 w-14 rounded border object-contain" /> : <div className="grid h-14 w-14 place-items-center rounded border text-xs text-muted-foreground">Logo</div>}
            <div className="space-y-1">
              <Label htmlFor="logo">Logo (PNG/JPG, max 300 KB)</Label>
              <Input id="logo" type="file" accept="image/*" onChange={onLogo} />
            </div>
            {form["logo_url"] ? <Button type="button" variant="ghost" size="sm" onClick={() => setForm((f) => ({ ...f, logo_url: "" }))}>Remove</Button> : null}
          </div>
          {FIELDS.map(([k, l]) => (
            <div key={k} className="space-y-1">
              <Label htmlFor={k}>{l}</Label>
              <Input id={k} value={form[k] ?? ""} onChange={set(k)} />
            </div>
          ))}
          {([["address", "Address"], ["bank_details", "Bank details"], ["invoice_footer", "Invoice footer"], ["terms", "Terms & conditions"]] as const).map(([k, l]) => (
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
