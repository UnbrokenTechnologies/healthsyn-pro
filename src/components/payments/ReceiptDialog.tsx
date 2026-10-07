import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CompanyHeader, CompanyFooter } from "@/components/common/CompanyHeader";
import { dt, money } from "@/lib/format";

type Receipt = {
  payment_number: string;
  amount: number | string;
  payment_mode: string;
  received_at: string;
  transaction_reference?: string | null;
  patient?: { full_name?: string | null; patient_code?: string | null } | null;
  invoice?: { invoice_number?: string | null } | null;
};

export function ReceiptDialog({ receipt }: { receipt: Receipt }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" aria-label="Print receipt"><Printer className="h-4 w-4" /></Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="no-print"><DialogTitle>Payment receipt</DialogTitle></DialogHeader>
        <article className="print-area space-y-4 text-sm">
          <header className="border-b pb-3"><CompanyHeader /></header>
          <h3 className="text-center text-base font-semibold uppercase tracking-wide">Receipt</h3>
          <dl className="grid grid-cols-2 gap-2">
            <dt className="text-muted-foreground">Receipt no.</dt><dd>{receipt.payment_number}</dd>
            <dt className="text-muted-foreground">Date</dt><dd>{dt(receipt.received_at)}</dd>
            <dt className="text-muted-foreground">Patient</dt><dd>{receipt.patient?.full_name} ({receipt.patient?.patient_code})</dd>
            <dt className="text-muted-foreground">Invoice</dt><dd>{receipt.invoice?.invoice_number ?? "—"}</dd>
            <dt className="text-muted-foreground">Mode</dt><dd className="capitalize">{receipt.payment_mode}</dd>
            {receipt.transaction_reference ? (<><dt className="text-muted-foreground">Reference</dt><dd>{receipt.transaction_reference}</dd></>) : null}
            <dt className="font-semibold">Amount received</dt><dd className="font-semibold">{money(receipt.amount)}</dd>
          </dl>
          <footer className="space-y-1 border-t pt-3 text-xs text-muted-foreground">
            <CompanyFooter />
            <p>This is a computer generated receipt.</p>
          </footer>
        </article>
        <div className="no-print flex justify-end"><Button onClick={() => window.print()}><Printer className="mr-1.5 h-4 w-4" />Print</Button></div>
      </DialogContent>
    </Dialog>
  );
}
