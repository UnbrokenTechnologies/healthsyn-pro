import { cn } from "@/lib/utils";

type Tone = "success" | "warning" | "danger" | "info" | "neutral" | "purple";

const TONES: Record<Tone, string> = {
  success: "bg-success/12 text-success border-success/25",
  warning: "bg-warning/15 text-warning-foreground border-warning/35",
  danger: "bg-destructive/10 text-destructive border-destructive/25",
  info: "bg-info/10 text-info border-info/25",
  neutral: "bg-muted text-muted-foreground border-border",
  purple: "bg-chart-5/12 text-chart-5 border-chart-5/25",
};

const MAP: Record<string, { label: string; tone: Tone }> = {
  paid: { label: "Paid", tone: "success" },
  partial: { label: "Partial", tone: "warning" },
  due: { label: "Due", tone: "danger" },
  refunded: { label: "Refunded", tone: "purple" },
  active: { label: "Active", tone: "success" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  void: { label: "Void", tone: "neutral" },
  booked: { label: "Booked", tone: "info" },
  confirmed: { label: "Confirmed", tone: "info" },
  checked_in: { label: "Checked In", tone: "info" },
  waiting: { label: "Waiting", tone: "warning" },
  in_progress: { label: "In Progress", tone: "warning" },
  completed: { label: "Completed", tone: "success" },
  no_show: { label: "No Show", tone: "neutral" },
  rescheduled: { label: "Rescheduled", tone: "info" },
  open: { label: "Counter Open", tone: "success" },
  closed: { label: "Closed", tone: "neutral" },
  verified: { label: "Verified", tone: "success" },
  discrepancy: { label: "Discrepancy", tone: "danger" },
  registered: { label: "Registered", tone: "neutral" },
  sample_pending: { label: "Sample Pending", tone: "warning" },
  sample_collected: { label: "Sample Collected", tone: "info" },
  processing: { label: "Processing", tone: "info" },
  under_review: { label: "Under Review", tone: "warning" },
  report_ready: { label: "Report Ready", tone: "purple" },
  report_approved: { label: "Approved", tone: "purple" },
  delivered: { label: "Delivered", tone: "success" },
  pending: { label: "Pending", tone: "warning" },
  synced: { label: "Synced", tone: "success" },
  syncing: { label: "Syncing", tone: "info" },
  failed: { label: "Failed", tone: "danger" },
  conflict: { label: "Conflict", tone: "danger" },
  confirmed_payment: { label: "Confirmed", tone: "success" },
  pending_verification: { label: "Pending Verification", tone: "warning" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  processed: { label: "Processed", tone: "success" },
  suspended: { label: "Suspended", tone: "danger" },
  inactive: { label: "Inactive", tone: "neutral" },
};

export function StatusBadge({ status, className }: { status: string | null | undefined; className?: string }) {
  if (!status) return null;
  const entry = MAP[status] ?? { label: status.replace(/_/g, " "), tone: "neutral" as Tone };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium capitalize",
        TONES[entry.tone],
        className,
      )}
    >
      {entry.label}
    </span>
  );
}
