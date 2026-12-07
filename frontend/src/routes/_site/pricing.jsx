import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@/lib/server-fn";
import { Check, Crown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import { money } from "@/lib/format";
import { getPlans } from "@/lib/public.functions";
import { requestSubscription } from "@/lib/seller.functions";

export const Route = createFileRoute("/_site/pricing")({
  loader: async () => ({ plans: await getPlans() }),
  head: () => ({
    meta: [
      { title: "Seller plans & free trial — hayfeed.pk" },
      {
        name: "description",
        content:
          "Every new seller gets two months free. Then choose Basic, Standard or Premium to keep listing fodder on hayfeed.pk.",
      },
    ],
  }),
  component: PricingPage,
});

function PricingPage() {
  const { plans } = Route.useLoaderData();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const request = useServerFn(requestSubscription);
  const [cycle, setCycle] = useState("monthly");
  const [busyKey, setBusyKey] = useState(null);
  const [requested, setRequested] = useState(null);

  const choose = async (plan) => {
    if (!isAuthenticated) {
      navigate({ to: "/register" });
      return;
    }
    setBusyKey(plan.key);
    try {
      const sub = await request({ data: { planKey: plan.key, billingCycle: cycle } });
      setRequested(sub);
      toast.success("Plan requested — pay offline and we'll activate it.");
    } catch (error) {
      const msg = error?.message || "Could not save your plan request.";
      if (/seller profile/i.test(msg)) {
        toast.error("Finish your seller profile first, then pick a plan.");
        navigate({ to: "/seller" });
      } else {
        toast.error(msg);
      }
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">For sellers</p>
        <h1 className="mt-2 font-heading text-4xl sm:text-5xl">Two months free, then pick a plan</h1>
        <p className="mt-4 text-muted-foreground">
          Every new seller starts on a free 2-month trial with full listing access. When it ends,
          choose a plan and pay offline — bank transfer or mobile wallet — and we activate it once
          your payment arrives.
        </p>
      </div>

      <div className="mt-8 flex justify-center">
        <div className="inline-flex rounded-full border border-border bg-card p-1">
          {[
            { key: "monthly", label: "Monthly" },
            { key: "yearly", label: "Yearly · save 2 months" },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setCycle(opt.key)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                cycle === opt.key
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        Buyers always pay the seller cash on delivery — only seller plans carry a fee.
      </p>

      {requested && (
        <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-accent/40 bg-secondary/50 px-5 py-4 text-sm">
          <p className="font-medium">
            {requested.plan_name} plan requested ({requested.billing_cycle}) — {money(requested.price)}
          </p>
          <p className="mt-1 text-muted-foreground">
            Pay by bank transfer or mobile wallet (Easypaisa / JazzCash). Our team will contact you on
            your registered number with the details, then activate your plan once payment is received.
            You can track the status from your seller dashboard.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button asChild size="sm" className="rounded-full">
              <Link to="/seller">Go to seller dashboard</Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="rounded-full">
              <Link to="/contact">Ask about payment</Link>
            </Button>
          </div>
        </div>
      )}

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {plans.map((plan) => {
          const premium = plan.key === "premium";
          const price = cycle === "yearly" ? plan.price_yearly : plan.price_monthly;
          return (
            <div
              key={plan.id}
              className={`flex flex-col rounded-3xl border p-7 ${
                premium
                  ? "border-accent/60 bg-primary text-primary-foreground shadow-[0_28px_70px_-45px_rgba(26,22,20,0.8)]"
                  : "border-border/70 bg-card"
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className={`font-heading text-2xl ${premium ? "text-primary-foreground" : ""}`}>
                  {plan.name}
                </h2>
                {premium && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold text-primary">
                    <Crown className="h-3 w-3" strokeWidth={2} /> Most visibility
                  </span>
                )}
              </div>
              <p className={`mt-1 text-sm ${premium ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                {plan.description}
              </p>

              <div className="mt-6">
                <span className={`font-heading text-4xl ${premium ? "text-primary-foreground" : ""}`}>
                  {money(price)}
                </span>
                <span className={premium ? "text-primary-foreground/70" : "text-muted-foreground"}>
                  {" "}
                  / {cycle === "yearly" ? "year" : "month"}
                </span>
                {cycle === "monthly" && plan.price_yearly ? (
                  <p className={`mt-1 text-xs ${premium ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                    or {money(plan.price_yearly)} billed yearly
                  </p>
                ) : null}
              </div>

              <ul className="mt-6 flex-1 space-y-2.5">
                {(plan.features || []).map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check
                      className={`mt-0.5 h-4 w-4 shrink-0 ${premium ? "text-accent" : "text-primary"}`}
                      strokeWidth={2.4}
                    />
                    <span className={premium ? "text-primary-foreground/90" : "text-foreground/80"}>{f}</span>
                  </li>
                ))}
              </ul>

              <Button
                onClick={() => choose(plan)}
                disabled={busyKey === plan.key}
                className={`mt-7 rounded-full ${
                  premium ? "bg-[#F5E7C6] text-primary hover:bg-[#EBD8AE]" : ""
                }`}
                variant={premium ? "default" : "outline"}
              >
                {busyKey === plan.key ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {isAuthenticated ? "Request this plan" : "Start free trial"}
              </Button>
            </div>
          );
        })}
      </div>

      <div className="mt-12 grid gap-5 rounded-3xl border border-border/70 bg-secondary/40 p-7 sm:p-10 md:grid-cols-2">
        <div>
          <h2 className="font-heading text-2xl">Buyers never pay here</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Browsing, contacting sellers and ordering are free for buyers, and every order is settled
            cash on delivery — no payment details needed to buy fodder.
          </p>
        </div>
        <div>
          <h2 className="font-heading text-2xl">How plan payment works</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Request a plan, then pay offline by bank transfer or mobile wallet. Our team confirms
            receipt and switches your plan on — usually within a few hours.
          </p>
          <Link to="/contact" className="mt-3 inline-block text-sm font-medium text-primary hover:underline">
            Questions about paying for a plan
          </Link>
        </div>
      </div>
    </div>
  );
}