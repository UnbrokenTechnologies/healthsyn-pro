import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/layout/AppShell";
import { useSession } from "@/hooks/useSession";
import { CenteredSpinner } from "@/components/common/states";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { employee, employeeLoading, signOut } = useSession();

  if (employeeLoading) return <CenteredSpinner label="Loading your workspace" />;

  if (!employee) {
    return (
      <div className="flex min-h-screen items-center justify-center px-5">
        <div className="max-w-md rounded-lg border bg-card p-8 text-center">
          <h1 className="text-lg font-semibold">No employee record linked</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your login exists but it isn't linked to an employee profile yet. Ask an administrator to create your
            employee record and link this email address.
          </p>
          <Button className="mt-5" variant="outline" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
      </div>
    );
  }

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
