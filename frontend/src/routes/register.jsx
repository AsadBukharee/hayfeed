import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Lock, Mail, Phone, User } from "lucide-react";
import { useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, AuthLink, Field, PasswordField, SubmitButton } from "@/components/auth/parts";
import { useAuth } from "@/lib/AuthContext";
import { sanitizeReturnTo } from "@/lib/authReturnTo";

export const Route = createFileRoute("/register")({
  validateSearch: (s) => ({ returnTo: typeof s.returnTo === "string" ? s.returnTo : undefined }),
  head: () => ({ meta: [{ title: "Create your account — hayfeed.pk" }] }),
  component: RegisterPage,
});

function RegisterPage() {
  const returnTo = sanitizeReturnTo(Route.useSearch().returnTo);
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(form);
      // Someone who came from a page goes back to it; everyone else lands on their dashboard.
      navigate({ href: returnTo === "/" ? "/dashboard" : returnTo, replace: true });
    } catch (err) {
      setError(err.message || "We could not create your account.");
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Join hayfeed.pk"
      subtitle="One free account to buy fodder and to sell your own harvest."
      footer={
        <>
          Already have an account?{" "}
          <AuthLink to="/login" returnTo={returnTo}>
            Sign in
          </AuthLink>
        </>
      }
    >
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-4">
        <Field
          id="register-name"
          label="Full name"
          icon={User}
          autoComplete="name"
          autoFocus
          placeholder="e.g. Ahmed Raza"
          value={form.full_name}
          onChange={set("full_name")}
          minLength={2}
          required
        />
        <Field
          id="register-email"
          label="Email"
          icon={Mail}
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={set("email")}
          required
        />
        <Field
          id="register-phone"
          label="Mobile number (optional)"
          icon={Phone}
          type="tel"
          autoComplete="tel"
          placeholder="+92 3XX XXXXXXX"
          value={form.phone}
          onChange={set("phone")}
          hint="Sellers use it to confirm your orders."
        />
        <PasswordField
          id="register-password"
          icon={Lock}
          autoComplete="new-password"
          value={form.password}
          onChange={set("password")}
          minLength={8}
          hint="At least 8 characters."
          required
        />
        <SubmitButton busy={busy} busyLabel="Creating your account…">
          Create account
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}
