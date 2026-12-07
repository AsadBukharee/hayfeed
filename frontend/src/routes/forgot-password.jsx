import { createFileRoute } from "@tanstack/react-router";
import { Mail, MailCheck } from "lucide-react";
import { useState } from "react";
import { api } from "@/api/client";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, AuthLink, Field, SubmitButton } from "@/components/auth/parts";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Reset your password — hayfeed.pk" }] }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api.post("/auth/password/forgot/", { email });
      setSent(true);
    } catch (err) {
      setError(err.message || "We could not send the reset email.");
    } finally {
      setBusy(false);
    }
  }

  const backToLogin = <AuthLink to="/login">Back to sign in</AuthLink>;

  if (sent) {
    return (
      <AuthLayout title="Check your email" footer={backToLogin}>
        <div className="text-center">
          <MailCheck className="mx-auto h-10 w-10 text-primary" strokeWidth={1.4} aria-hidden="true" />
          <p className="mt-4 text-sm text-foreground/80">
            If an account exists for <span className="font-medium text-foreground">{email}</span>, a link to choose
            a new password is on its way. It can take a minute to arrive.
          </p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Forgot your password?" subtitle="We'll email you a link to choose a new one." footer={backToLogin}>
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-4">
        <Field
          id="forgot-email"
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
        <SubmitButton busy={busy} busyLabel="Sending…">
          Send reset link
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}
