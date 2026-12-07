import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Lock, Mail } from "lucide-react";
import { useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, AuthLink, Field, PasswordField, SubmitButton } from "@/components/auth/parts";
import { useAuth } from "@/lib/AuthContext";
import { sanitizeReturnTo } from "@/lib/authReturnTo";

export const Route = createFileRoute("/login")({
  validateSearch: (s) => ({ returnTo: typeof s.returnTo === "string" ? s.returnTo : undefined }),
  head: () => ({ meta: [{ title: "Sign in — hayfeed.pk" }] }),
  component: LoginPage,
});

function LoginPage() {
  const returnTo = sanitizeReturnTo(Route.useSearch().returnTo);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login({ email, password });
      navigate({ href: returnTo, replace: true });
    } catch (err) {
      setError(err.message || "That email and password do not match.");
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to order fodder or manage your listings."
      footer={
        <>
          New to hayfeed.pk?{" "}
          <AuthLink to="/register" returnTo={returnTo}>
            Create a free account
          </AuthLink>
        </>
      }
    >
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-4">
        <Field
          id="login-email"
          label="Email"
          icon={Mail}
          type="email"
          autoComplete="email"
          autoFocus
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <PasswordField
          id="login-password"
          icon={Lock}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          action={
            <AuthLink to="/forgot-password" returnTo={returnTo} className="text-xs text-primary hover:underline">
              Forgot password?
            </AuthLink>
          }
        />
        <SubmitButton busy={busy} busyLabel="Signing in…">
          Sign in
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}
