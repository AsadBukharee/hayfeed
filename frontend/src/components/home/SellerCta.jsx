import { Link } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { Stagger, StaggerItem, Reveal } from "@/components/home/motion";

export default function SellerCta() {
  const t = useT();
  const perks = [t("seller.perk1"), t("seller.perk2"), t("seller.perk3"), t("seller.perk4")];

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <Reveal>
        <div className="gradient-pan relative overflow-hidden rounded-3xl bg-[linear-gradient(110deg,#1f5e3a,#2f7d4f,#3f6b4a,#b9792a)] px-7 py-12 text-primary-foreground sm:px-12 lg:px-16">
          <div className="animate-float pointer-events-none absolute -right-20 -top-16 h-64 w-64 rounded-full border border-amber-300/30" />
          <div className="animate-float-slow pointer-events-none absolute -bottom-28 right-24 h-72 w-72 rounded-full border border-amber-200/20" />
          <div className="animate-float-slower pointer-events-none absolute left-1/3 -top-10 h-40 w-40 rounded-full bg-amber-300/10 blur-2xl" />

          <div className="relative grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-200">
                {t("seller.eyebrow")}
              </p>
              <h2 className="mt-3 max-w-xl font-heading text-3xl leading-tight sm:text-4xl">
                {t("seller.title")}
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-primary-foreground/80">
                {t("seller.body")}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild className="rounded-full bg-amber-200 px-6 text-primary hover:bg-amber-100">
                  <Link to="/register">
                    {t("seller.start")} <ArrowRight className="ml-1.5 h-4 w-4" strokeWidth={1.8} />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="rounded-full border-amber-200/50 bg-transparent px-6 text-primary-foreground hover:bg-white/10 hover:text-primary-foreground"
                >
                  <Link to="/pricing">{t("seller.compare")}</Link>
                </Button>
              </div>
            </div>

            <Stagger className="space-y-3">
              {perks.map((p) => (
                <StaggerItem key={p} className="flex items-start gap-3 text-sm text-primary-foreground/90">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-200 text-primary">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {p}
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </div>
      </Reveal>
    </section>
  );
}