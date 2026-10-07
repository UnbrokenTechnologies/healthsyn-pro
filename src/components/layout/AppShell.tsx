import { useCompany } from "@/hooks/useCompany";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  BarChart3,
  Building2,
  CalendarDays,
  CircleDollarSign,
  ClipboardList,
  FileText,
  FlaskConical,
  LayoutDashboard,
  Menu,
  PackageCheck,
  Receipt,
  RefreshCw,
  Settings,
  ShieldCheck,
  Users,
  UsersRound,
  Wallet,
  WifiOff,
  Wifi,
  LogOut,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useSession } from "@/hooks/useSession";
import { useSyncState } from "@/hooks/useSyncState";
import { SyncManager } from "@/lib/offline/sync";
import { initials } from "@/lib/format";
import { GlobalSearch } from "@/components/layout/GlobalSearch";

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  permission?: string;
}

const NAV: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/patients", label: "Patients", icon: Users, permission: "patient.view" },
  { to: "/bookings", label: "Bookings", icon: CalendarDays, permission: "booking.view" },
  { to: "/billing", label: "Billing", icon: Receipt, permission: "billing.create" },
  { to: "/invoices", label: "Invoices", icon: FileText, permission: "invoice.print" },
  { to: "/payments", label: "Payments", icon: Wallet, permission: "payment.collect" },
  { to: "/diagnostics", label: "Diagnostics", icon: FlaskConical, permission: "sample.manage" },
  { to: "/report-delivery", label: "Report Delivery", icon: PackageCheck, permission: "report.deliver" },
  { to: "/counters", label: "Counters", icon: ClipboardList, permission: "counter.open" },
  { to: "/accounts", label: "Accounts", icon: CircleDollarSign, permission: "analytics.view" },
  { to: "/analytics", label: "Analytics", icon: BarChart3, permission: "analytics.view" },
  { to: "/employees", label: "Employees", icon: UsersRound, permission: "employee.manage" },
  { to: "/branches", label: "Branches", icon: Building2, permission: "settings.manage" },
  { to: "/sync-center", label: "Sync Centre", icon: RefreshCw },
  { to: "/audit-logs", label: "Audit Logs", icon: ShieldCheck, permission: "audit.view" },
  { to: "/settings", label: "Settings", icon: Settings, permission: "settings.manage" },
];

const MOBILE_NAV = NAV.slice(0, 5);

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { can } = useSession();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const items = NAV.filter((i) => !i.permission || can(i.permission));

  return (
    <nav className="flex flex-col gap-0.5 px-2" aria-label="Main">
      {items.map((item) => {
        const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
              active
                ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
            )}
          >
            <item.icon className="h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function ConnectionPill() {
  const { online, syncing, pending, failed } = useSyncState();
  const label = !online ? "Offline Mode" : failed > 0 ? "Sync Failed" : syncing ? "Syncing" : pending > 0 ? `${pending} queued` : "Online";
  const tone = !online
    ? "bg-warning/15 text-warning-foreground border-warning/40"
    : failed > 0
      ? "bg-destructive/10 text-destructive border-destructive/30"
      : "bg-success/12 text-success border-success/25";
  return (
    <Link
      to="/sync-center"
      className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium", tone)}
      title="Open Sync Centre"
    >
      {online ? <Wifi className="h-3.5 w-3.5" aria-hidden /> : <WifiOff className="h-3.5 w-3.5" aria-hidden />}
      {label}
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { employee, branch, branchId, setBranchId, signOut } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    SyncManager.start();
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || e.key === "F10") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const { data: company } = useCompany();

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col bg-sidebar lg:flex">
        <div className="flex items-center gap-2 px-5 py-4">
          {company?.logo_url ? (
            <img src={company.logo_url} alt="" className="h-8 w-8 rounded-md bg-card object-contain" />
          ) : (
            <div className="grid h-8 w-8 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
              <Activity className="h-4 w-4" aria-hidden />
            </div>
          )}
          <div className="leading-tight">
            <p className="text-sm font-semibold text-sidebar-accent-foreground">{company?.name ?? "MediCore"}</p>
            <p className="text-[11px] text-sidebar-foreground/70">{company?.tagline ?? "Healthcare Suite"}</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto pb-6">
          <NavList />
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-card/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-card/80 sm:px-4 no-print">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 bg-sidebar p-0">
              <SheetTitle className="px-5 py-4 text-sm font-semibold text-sidebar-accent-foreground">{company?.name ?? "MediCore"}</SheetTitle>
              <div className="overflow-y-auto pb-8">
                <NavList onNavigate={() => setMobileOpen(false)} />
              </div>
            </SheetContent>
          </Sheet>

          <Select value={branchId ?? ""} onValueChange={setBranchId}>
            <SelectTrigger className="h-9 w-[150px] sm:w-[210px]" aria-label="Active branch">
              <SelectValue placeholder="Select branch" />
            </SelectTrigger>
            <SelectContent>
              {(employee?.branches ?? []).map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.branch_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            className="hidden h-9 flex-1 justify-start gap-2 text-muted-foreground md:flex"
            onClick={() => setSearchOpen(true)}
          >
            <Search className="h-4 w-4" aria-hidden />
            Search patients, bookings, invoices…
            <kbd className="ml-auto rounded border px-1.5 text-[10px]">⌘K</kbd>
          </Button>

          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Search" onClick={() => setSearchOpen(true)}>
              <Search className="h-4 w-4" />
            </Button>
            <ConnectionPill />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-9 gap-2 px-2">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {initials(employee?.full_name)}
                  </span>
                  <span className="hidden text-sm sm:inline">{employee?.full_name ?? "Account"}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="space-y-0.5">
                  <p className="text-sm">{employee?.full_name}</p>
                  <p className="text-xs font-normal text-muted-foreground">
                    {employee?.employee_code} · {employee?.roles[0]?.name ?? "No role"}
                  </p>
                  <p className="text-xs font-normal text-muted-foreground">{branch?.branch_name}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void signOut()}>
                  <LogOut className="mr-2 h-4 w-4" aria-hidden />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] px-3 pb-24 pt-4 sm:px-5 lg:pb-10">{children}</main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-card lg:hidden no-print"
        aria-label="Quick navigation"
      >
        {MOBILE_NAV.map((item) => {
          const active = pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex flex-col items-center gap-1 py-2 text-[11px]",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <item.icon className="h-5 w-5" aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
