import { Link } from "@tanstack/react-router";
import { Wheat } from "lucide-react";

// Full-screen card shared by the sign-in, sign-up and password pages.
export function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-10 text-foreground">
      <div className="aurora-blob pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-amber-300/25 blur-3xl" />
      <div className="aurora-blob pointer-events-none absolute -right-16 bottom-10 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl" />
      <div className="relative w-full max-w-md">
        <div className="mb-7 text-center">
          <Link to="/" className="inline-flex items-center gap-2.5" aria-label="hayfeed.pk home">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Wheat className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <span className="font-heading text-3xl leading-none tracking-tight">
              hayfeed<span className="text-accent">.</span>pk
            </span>
          </Link>
          <h1 className="mt-6 font-heading text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="glass-card rounded-3xl p-7 sm:p-8">{children}</div>
        {footer && <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p>}
      </div>
    </div>
  );
}
