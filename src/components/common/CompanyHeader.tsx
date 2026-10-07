import { useCompany } from "@/hooks/useCompany";

type Branch = { branch_name?: string | null; address?: string | null; city?: string | null; phone?: string | null; gst_number?: string | null } | null | undefined;

export function CompanyHeader({ branch }: { branch?: Branch }) {
  const { data: c } = useCompany();
  const addr = [c?.address, c?.city, c?.state, c?.pincode].filter(Boolean).join(", ");
  const ids = [
    c?.gst_number || branch?.gst_number ? `GSTIN: ${c?.gst_number || branch?.gst_number}` : null,
    c?.cin_number ? `CIN: ${c.cin_number}` : null,
    c?.pan_number ? `PAN: ${c.pan_number}` : null,
    c?.registration_number ? `Reg: ${c.registration_number}` : null,
  ].filter(Boolean);
  return (
    <div className="flex items-start gap-3">
      {c?.logo_url ? <img src={c.logo_url} alt={`${c.name} logo`} className="h-14 w-14 rounded object-contain" /> : null}
      <div className="space-y-0.5">
        <h2 className="text-lg font-semibold leading-tight">{c?.legal_name || c?.name || branch?.branch_name}</h2>
        {c?.tagline ? <p className="text-xs text-muted-foreground">{c.tagline}</p> : null}
        {addr ? <p className="text-xs text-muted-foreground">{addr}</p> : null}
        <p className="text-xs text-muted-foreground">
          {[c?.phone, c?.email, c?.website].filter(Boolean).join(" · ")}
        </p>
        {ids.length ? <p className="text-xs text-muted-foreground">{ids.join(" · ")}</p> : null}
        {branch?.branch_name ? (
          <p className="text-xs text-muted-foreground">
            Branch: {branch.branch_name}
            {branch.phone ? ` · ${branch.phone}` : ""}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function CompanyFooter() {
  const { data: c } = useCompany();
  return (
    <>
      {c?.bank_details ? <p className="whitespace-pre-line">Bank: {c.bank_details}</p> : null}
      {c?.terms ? <p className="whitespace-pre-line">{c.terms}</p> : null}
      {c?.invoice_footer ? <p className="whitespace-pre-line">{c.invoice_footer}</p> : null}
    </>
  );
}
