import { useAuth } from "@/lib/AuthContext";
import { Loader2, ShieldAlert } from "lucide-react";
import { Link } from "@tanstack/react-router";

export default function AdminOnly({ children }) {
  const { user, isLoadingAuth } = useAuth();

  if (isLoadingAuth) {
    return (
      <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-16 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Checking your access…
      </div>
    );
  }

  if (user?.role !== "admin") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto h-12 w-12 text-muted-foreground" strokeWidth={1.4} />
        <h1 className="mt-4 font-heading text-3xl">Superadmin access required</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This area manages the whole marketplace. Only superadmin (admin) accounts can open it.
          Ask a workspace administrator to make your account an admin if you need access.
        </p>
        <Link to="/dashboard" className="mt-5 inline-block text-sm font-medium text-primary hover:underline">
          Back to my dashboard
        </Link>
      </div>
    );
  }

  return children;
}