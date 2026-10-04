import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Activity, ArrowRight, Building2, Eye, EyeOff, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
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

const fieldLabel = "ml-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground";
const fieldInput =
  "h-12 rounded-2xl border-none bg-muted/60 px-5 text-base outline-none transition-all placeholder:text-muted-foreground/50 focus-visible:ring-2 focus-visible:ring-ring";

const pillars = [
  { icon: ShieldCheck, label: "Fully audited actions" },
  { icon: Building2, label: "Multi-branch console" },
  { icon: RefreshCw, label: "Offline-first sync" },
];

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
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <section className="relative overflow-hidden bg-auth-panel px-6 pb-20 pt-12 text-white sm:px-8 lg:flex lg:flex-col lg:justify-between lg:px-12 lg:pb-12 lg:pt-14">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-accent/15 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -left-32 bottom-8 h-64 w-64 rounded-full bg-white/5 blur-3xl" />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-accent text-accent-foreground shadow-lg shadow-black/30">
              <Activity className="h-6 w-6" aria-hidden />
            </div>
            <span className="text-2xl font-bold tracking-tight text-white">MediCore</span>
          </div>
          <h1 className="mt-8 font-display text-[2rem] leading-[1.15] text-white sm:text-4xl lg:mt-24 lg:text-[2.75rem]">
            Staff sign in
          </h1>
          <p className="mt-2 text-sm font-medium tracking-wide text-white/60 lg:mt-3 lg:text-base">
            Secure enterprise access
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/45 lg:mt-6 lg:text-[15px]">
            One console for every branch, counter and report — billing, payments, reconciliation and diagnostic
            hand-over, fully audited.
          </p>
        </div>

        <div className="relative z-10 mt-10 hidden gap-4 lg:mt-24 lg:grid lg:grid-cols-3">
          {pillars.map(({ icon: Icon, label }) => (
            <div key={label} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <Icon className="h-4 w-4 text-accent" aria-hidden />
              <p className="mt-2 text-xs font-medium leading-snug text-white/70">{label}</p>
            </div>
          ))}
        </div>

        <p className="relative z-10 mt-10 hidden text-xs text-white/40 lg:block">
          Protected health information. Authorised staff only.
        </p>
      </section>

      {/* Form section */}
      <section className="relative z-10 px-4 pb-12 sm:px-6 lg:z-auto lg:flex lg:items-center lg:justify-center lg:px-10 lg:pb-20">
        <div className="mx-auto -mt-14 w-full max-w-md rounded-[2rem] border border-border/60 bg-card p-6 shadow-[0_24px_60px_-16px_oklch(0.2_0.04_250/0.28)] sm:p-8 lg:mt-0">
          <div className="hidden lg:block">
            <h2 className="font-display text-xl tracking-tight text-card-foreground">Welcome back</h2>
            <p className="mt-1 text-sm text-muted-foreground">Use the credentials issued by your administrator.</p>
          </div>

          <Tabs defaultValue="signin" className="mt-6">
            <TabsList className="grid h-12 w-full grid-cols-2 rounded-2xl bg-muted p-1">
              <TabsTrigger
                value="signin"
                className="rounded-xl font-semibold data-[state=active]:bg-card data-[state=active]:shadow-sm"
              >
                Sign in
              </TabsTrigger>
              <TabsTrigger
                value="signup"
                className="rounded-xl font-semibold data-[state=active]:bg-card data-[state=active]:shadow-sm"
              >
                Create account
              </TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="mt-6">
              <form className="space-y-5" onSubmit={signInForm.handleSubmit(onSignIn)} noValidate>
                <div className="space-y-2">
                  <Label htmlFor="email" className={fieldLabel}>Work email</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="staff@medicore.in"
                    className={fieldInput}
                    {...signInForm.register("email")}
                  />
                  <p className="text-xs text-destructive">{signInForm.formState.errors.email?.message}</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className={fieldLabel}>Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showSignInPw ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className={`${fieldInput} pr-12`}
                      {...signInForm.register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignInPw((v) => !v)}
                      aria-label={showSignInPw ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {showSignInPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-destructive">{signInForm.formState.errors.password?.message}</p>
                </div>
                <Button
                  type="submit"
                  disabled={busy}
                  className="group h-12 w-full rounded-2xl bg-auth-panel text-sm font-bold text-white shadow-lg shadow-auth-panel/30 transition-transform hover:bg-auth-panel-soft active:scale-[0.99]"
                >
                  {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Sign in
                  {busy ? null : (
                    <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  )}
                </Button>
                <button
                  type="button"
                  onClick={() => void onReset()}
                  className="w-full text-center text-xs font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
                >
                  Forgot password?
                </button>
              </form>
            </TabsContent>

            <TabsContent value="signup" className="mt-6">
              <form className="space-y-5" onSubmit={signUpForm.handleSubmit(onSignUp)} noValidate>
                <div className="space-y-2">
                  <Label htmlFor="full_name" className={fieldLabel}>Full name</Label>
                  <Input
                    id="full_name"
                    placeholder="Your full name"
                    className={fieldInput}
                    {...signUpForm.register("full_name")}
                  />
                  <p className="text-xs text-destructive">{signUpForm.formState.errors.full_name?.message}</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="su-email" className={fieldLabel}>Work email</Label>
                  <Input
                    id="su-email"
                    type="email"
                    autoComplete="email"
                    placeholder="staff@medicore.in"
                    className={fieldInput}
                    {...signUpForm.register("email")}
                  />
                  <p className="text-xs text-destructive">{signUpForm.formState.errors.email?.message}</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="su-password" className={fieldLabel}>Password</Label>
                  <div className="relative">
                    <Input
                      id="su-password"
                      type={showSignUpPw ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      className={`${fieldInput} pr-12`}
                      {...signUpForm.register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignUpPw((v) => !v)}
                      aria-label={showSignUpPw ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {showSignUpPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-destructive">{signUpForm.formState.errors.password?.message}</p>
                </div>
                <Button
                  type="submit"
                  disabled={busy}
                  className="group h-12 w-full rounded-2xl bg-auth-panel text-sm font-bold text-white shadow-lg shadow-auth-panel/30 transition-transform hover:bg-auth-panel-soft active:scale-[0.99]"
                >
                  {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Create account
                  {busy ? null : (
                    <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  )}
                </Button>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  The first account created becomes the organisation administrator. Later accounts must be linked to an
                  employee record by an administrator.
                </p>
              </form>
            </TabsContent>
          </Tabs>
        </div>

        <p className="mx-auto mt-6 max-w-md text-center text-xs text-muted-foreground lg:hidden">
          Protected health information. Authorised staff only.
        </p>
      </section>
    </div>
  );
}
