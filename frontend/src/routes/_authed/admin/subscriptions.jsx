import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import AdminOnly from "@/components/admin/AdminOnly";
import DashboardShell from "@/components/dashboard/DashboardShell";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { activateSubscription, cancelSubscription } from "@/lib/admin.functions";
import { dateLabel, money } from "@/lib/format";
import { db } from "@/api/client";

export const Route = createFileRoute("/_authed/admin/subscriptions")({
  head: () => ({ meta: [{ title: "Subscriptions — Admin" }] }),
  component: AdminSubscriptions,
});

const items = (res) => (Array.isArray(res) ? res : res?.items ?? []);

function AdminSubscriptions() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-subscriptions"],
    queryFn: async () => {
      const [subs, plans] = await Promise.all([
        db.entities.Subscription.list({ sort: "-created_date", limit: 200 }),
        db.entities.SubscriptionPlan.list({ sort: "price_monthly", limit: 20 }),
      ]);
      return { subs: items(subs), plans: items(plans) };
    },
  });

  const subs = data?.subs || [];
  const plans = data?.plans || [];

  const activate = async (sub) => {
    setBusyId(sub.id);
    try {
      await activateSubscription({ data: { id: sub.id } });
      toast.success("Plan activated for the seller");
      queryClient.invalidateQueries({ queryKey: ["admin-subscriptions"] });
    } catch (error) {
      toast.error(error?.message || "Could not activate this plan.");
    } finally {
      setBusyId(null);
    }
  };

  const cancel = async (sub) => {
    setBusyId(sub.id);
    try {
      await cancelSubscription({ data: { id: sub.id } });
      toast.success("Subscription cancelled");
      queryClient.invalidateQueries({ queryKey: ["admin-subscriptions"] });
    } catch (error) {
      toast.error(error?.message || "Could not cancel this subscription.");
    } finally {
      setBusyId(null);
    }
  };

  const savePlan = async (plan, patch) => {
    setBusyId(plan.id);
    try {
      await db.entities.SubscriptionPlan.update(plan.id, patch);
      toast.success("Plan updated");
      queryClient.invalidateQueries({ queryKey: ["admin-subscriptions"] });
    } catch (error) {
      toast.error(error?.message || "Could not update the plan.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminOnly>
      <DashboardShell
        section="admin"
        title="Subscriptions & plans"
        description="Trial conversions, plan requests and the prices sellers pay."
      >
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading subscriptions…
          </div>
        ) : (
          <>
            <section>
              <h2 className="font-heading text-2xl">Plan requests</h2>
              <div className="mt-4 space-y-3">
                {!subs.length ? (
                  <p className="rounded-2xl border border-dashed border-border bg-card/60 p-6 text-sm text-muted-foreground">
                    No subscription requests yet.
                  </p>
                ) : (
                  subs.map((s) => (
                    <div key={s.id} className="rounded-2xl border border-border/70 bg-card p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{s.seller_name}</p>
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] capitalize">
                          {s.plan_name} · {s.billing_cycle}
                        </span>
                        <StatusBadge status={s.status} />
                        <StatusBadge status={s.payment_status} />
                        <span className="ml-auto font-heading text-lg">{money(s.price)}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {dateLabel(s.started_date)} → {dateLabel(s.ends_date)}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {s.status !== "active" && (
                          <Button
                            size="sm"
                            className="rounded-full"
                            disabled={busyId === s.id}
                            onClick={() => activate(s)}
                          >
                            Mark paid & activate
                          </Button>
                        )}
                        {s.status !== "cancelled" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="rounded-full text-destructive"
                            disabled={busyId === s.id}
                            onClick={() => cancel(s)}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="mt-10">
              <h2 className="font-heading text-2xl">Plan pricing & limits</h2>
              <div className="mt-4 space-y-3">
                {plans.map((p) => (
                  <PlanRow key={p.id} plan={p} onSave={savePlan} busy={busyId === p.id} />
                ))}
              </div>
            </section>
          </>
        )}
      </DashboardShell>
    </AdminOnly>
  );
}

function PlanRow({ plan, onSave, busy }) {
  const [monthly, setMonthly] = useState(plan.price_monthly ?? "");
  const [yearly, setYearly] = useState(plan.price_yearly ?? "");
  const [limit, setLimit] = useState(plan.listing_limit ?? "");

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border/70 bg-card p-4">
      <div className="min-w-[110px]">
        <p className="font-heading text-xl capitalize">{plan.name}</p>
        <p className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
          {plan.active === false ? "Hidden" : "Live"}
        </p>
      </div>
      <div>
        <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Monthly</label>
        <Input value={monthly} onChange={(e) => setMonthly(e.target.value)} inputMode="numeric" className="mt-1 h-9 w-28" />
      </div>
      <div>
        <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Yearly</label>
        <Input value={yearly} onChange={(e) => setYearly(e.target.value)} inputMode="numeric" className="mt-1 h-9 w-28" />
      </div>
      <div>
        <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Listing limit</label>
        <Input value={limit} onChange={(e) => setLimit(e.target.value)} inputMode="numeric" className="mt-1 h-9 w-24" />
      </div>
      <Button
        size="sm"
        className="ml-auto rounded-full"
        disabled={busy}
        onClick={() =>
          onSave(plan, {
            price_monthly: Number(monthly) || 0,
            price_yearly: Number(yearly) || 0,
            listing_limit: Number(limit) || 0,
          })
        }
      >
        {busy ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Save className="mr-1.5 h-3.5 w-3.5" />}
        Save
      </Button>
    </div>
  );
}