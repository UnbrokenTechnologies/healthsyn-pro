import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Activity, Eye, EyeOff, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Staff Sign In — MediCore" },
      { name: "description", content: "Secure sign in for branch, billing, laboratory and accounts staff." },
      { property: "og:title", content: "Staff Sign In — MediCore" },
      { property: "og:description", content: "Secure sign in for healthcare branch and counter staff." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

const signInSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});
const signUpSchema = signInSchema.extend({
  full_name: z.string().min(2, "Enter your full name"),
});

type SignIn = z.infer<typeof signInSchema>;
type SignUp = z.infer<typeof signUpSchema>;

function AuthPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [showSignInPw, setShowSignInPw] = useState(false);
  const [showSignUpPw, setShowSignUpPw] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  const signInForm = useForm<SignIn>({ resolver: zodResolver(signInSchema), defaultValues: { email: "", password: "" } });
  const signUpForm = useForm<SignUp>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: "", password: "", full_name: "" },
  });

  const onSignIn = async (values: SignIn) => {
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword(values);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Signed in");
    void navigate({ to: "/dashboard", replace: true });
  };

  const onSignUp = async (values: SignUp) => {
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: { emailRedirectTo: window.location.origin, data: { full_name: values.full_name } },
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (!data.session) {
      toast.success("Check your email to confirm your account before signing in.");
      return;
    }
    void navigate({ to: "/dashboard", replace: true });
  };

  const onReset = async () => {
    const email = signInForm.getValues("email");
    if (!email) {
      toast.error("Enter your email first, then tap Forgot password.");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) toast.error(error.message);
    else toast.success("Password reset link sent to your email.");
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <Activity className="h-4 w-4" aria-hidden />
          </div>
          <span className="font-semibold text-sidebar-accent-foreground">MediCore</span>
        </div>
        <div>
          <h2 className="max-w-sm text-3xl font-semibold text-sidebar-accent-foreground">
            One console for every branch, counter and report.
          </h2>
          <p className="mt-3 max-w-sm text-sm text-sidebar-foreground/75">
            Billing, payments, reconciliation and diagnostic report hand-over — fully audited and available offline.
          </p>
        </div>
        <p className="text-xs text-sidebar-foreground/60">Protected health information. Authorised staff only.</p>
      </div>

      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold tracking-tight">Staff sign in</h1>
          <p className="mt-1 text-sm text-muted-foreground">Use the credentials issued by your administrator.</p>

          <Tabs defaultValue="signin" className="mt-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign in</TabsTrigger>
              <TabsTrigger value="signup">Create account</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form className="space-y-4" onSubmit={signInForm.handleSubmit(onSignIn)} noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="email">Work email</Label>
                  <Input id="email" type="email" autoComplete="email" {...signInForm.register("email")} />
                  <p className="text-xs text-destructive">{signInForm.formState.errors.email?.message}</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showSignInPw ? "text" : "password"}
                      autoComplete="current-password"
                      className="pr-10"
                      {...signInForm.register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignInPw((v) => !v)}
                      aria-label={showSignInPw ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {showSignInPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-destructive">{signInForm.formState.errors.password?.message}</p>
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Sign in
                </Button>
                <button type="button" onClick={() => void onReset()} className="w-full text-center text-xs text-muted-foreground underline">
                  Forgot password?
                </button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form className="space-y-4" onSubmit={signUpForm.handleSubmit(onSignUp)} noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="full_name">Full name</Label>
                  <Input id="full_name" {...signUpForm.register("full_name")} />
                  <p className="text-xs text-destructive">{signUpForm.formState.errors.full_name?.message}</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="su-email">Work email</Label>
                  <Input id="su-email" type="email" autoComplete="email" {...signUpForm.register("email")} />
                  <p className="text-xs text-destructive">{signUpForm.formState.errors.email?.message}</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="su-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="su-password"
                      type={showSignUpPw ? "text" : "password"}
                      autoComplete="new-password"
                      className="pr-10"
                      {...signUpForm.register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignUpPw((v) => !v)}
                      aria-label={showSignUpPw ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {showSignUpPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-destructive">{signUpForm.formState.errors.password?.message}</p>
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Create account
                </Button>
                <p className="text-xs text-muted-foreground">
                  The first account created becomes the organisation administrator. Later accounts must be linked to an
                  employee record by an administrator.
                </p>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
