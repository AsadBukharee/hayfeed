import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, PasswordField, SubmitButton } from "@/components/auth/parts";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Choose a new password — hayfeed.pk" }] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  // Read raw: the router's search parser would turn an all-digit token into a number.
  const token = new URLSearchParams(window.location.search).get("token");
  const { resetPassword } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const newLink = (
    <Link to="/forgot-password" className="font-medium text-primary hover:underline">
      Request a new link
    </Link>
  );

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await resetPassword({ token, password });
      navigate({ to: "/dashboard", replace: true });
    } catch (err) {
      setError(err.message || "We could not save your new password.");
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <AuthLayout title="This link is incomplete" footer={newLink}>
        <p className="text-center text-sm text-foreground/80">
          The password link you opened is missing its code. Request a new email and open the link from there.
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Choose a new password" subtitle="You'll be signed in as soon as it is saved." footer={newLink}>
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-4">
        <PasswordField
          id="reset-password"
          label="New password"
          icon={Lock}
          autoComplete="new-password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
          hint="At least 8 characters."
          required
        />
        <SubmitButton busy={busy} busyLabel="Saving…">
          Save password and sign in
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}
