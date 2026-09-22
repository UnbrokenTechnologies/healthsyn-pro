import { format, parseISO } from "date-fns";

export function money(value: number | string | null | undefined, currency = "₹"): string {
  const n = Number(value ?? 0);
  return `${currency}${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function num(value: number | string | null | undefined): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

export function dt(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? parseISO(value) : value;
  return format(d, "dd MMM yyyy, hh:mm a");
}

export function dateOnly(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? parseISO(value) : value;
  return format(d, "dd MMM yyyy");
}

export function timeOnly(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? parseISO(value) : value;
  return format(d, "hh:mm a");
}

export function initials(name: string | null | undefined): string {
  if (!name) return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export function maskId(value: string | null | undefined): string {
  if (!value) return "—";
  const tail = value.slice(-4);
  return `${"X".repeat(Math.max(0, value.length - 4))}${tail}`;
}
