import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, ShieldCheck, WifiOff, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MediCore — Healthcare Billing, Booking & Report Delivery Suite" },
      {
        name: "description",
        content:
          "Multi-branch healthcare billing, bookings, counter reconciliation and auditable diagnostic report delivery — online and offline.",
      },
      { property: "og:title", content: "MediCore — Healthcare Operations Suite" },
      {
        property: "og:description",
        content: "Branch and counter level billing, payments, invoices, refunds and report delivery tracking.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground">
            <Activity className="h-4 w-4" aria-hidden />
          </div>
          <span className="font-semibold">MediCore</span>
        </div>
        <Button asChild size="sm">
          <Link to="/auth">Staff sign in</Link>
        </Button>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-20">
        <section className="py-14">
          <p className="text-sm font-medium text-accent">Healthcare operations platform</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
            Billing, bookings and report delivery across every branch and counter.
          </h1>
          <p className="mt-4 max-w-xl text-muted-foreground">
            Purpose-built for diagnostic centres, pathology labs and imaging chains. Every rupee is traceable to a
            branch, counter, session and employee — and every report hand-over is permanently recorded.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/auth">Open the console</Link>
            </Button>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: Receipt,
              title: "Counter-wise accounting",
              body: "Open and close counter sessions with cash reconciliation, expenses, transfers and discrepancy review.",
            },
            {
              icon: ShieldCheck,
              title: "Auditable delivery",
              body: "Who collected the report, their relationship, phone and ID — captured at hand-over, never overwritten.",
            },
            {
              icon: WifiOff,
              title: "Works offline",
              body: "Register patients, bill and take cash without internet. Everything syncs automatically when you reconnect.",
            },
          ].map((f) => (
            <article key={f.title} className="rounded-lg border bg-card p-5 shadow-[var(--shadow-card)]">
              <f.icon className="h-5 w-5 text-accent" aria-hidden />
              <h2 className="mt-3 font-medium">{f.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
