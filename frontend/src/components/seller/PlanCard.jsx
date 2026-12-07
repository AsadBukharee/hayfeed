import { Link } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import StatusBadge from "@/components/common/StatusBadge";
import { dateLabel } from "@/lib/format";

export default function PlanCard({ profile, activeCount = 0, limit = 5 }) {
  const trial = profile.plan_status === "trial";
  const pct = Math.min(100, Math.round((activeCount / (limit || 1)) * 100));

  return (
    <div className="rounded-2xl border border-border/70 bg-card p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Your plan
          </p>
          <h2 className="mt-1 flex items-center gap-2 font-heading text-2xl capitalize">
            {profile.plan}
            {profile.plan === "premium" && <Crown className="h-4 w-4 text-accent" strokeWidth={2} />}
          </h2>
        </div>
        <StatusBadge status={profile.plan_status} />
      </div>

      <p className="mt-2 text-sm text-muted-foreground">
        {trial
          ? `Free trial ends ${dateLabel(profile.trial_ends_date)}`
          : `Renews / ends ${dateLabel(profile.subscription_ends_date)}`}
      </p>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Live listings</span>
          <span>
            {activeCount} / {limit}
          </span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <Button asChild variant="outline" className="mt-5 w-full rounded-full">
        <Link to="/pricing">{trial ? "Choose a plan" : "Compare plans"}</Link>
      </Button>
    </div>
  );
}