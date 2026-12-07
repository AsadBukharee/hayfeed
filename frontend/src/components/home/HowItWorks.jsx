import { Link } from "@tanstack/react-router";
import { ArrowRight, MessageCircle, ShoppingBasket } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { Stagger, StaggerItem } from "@/components/home/motion";

export default function HowItWorks() {
  const t = useT();

  const paths = [
    {
      icon: ShoppingBasket,
      label: t("how.buyLabel"),
      title: t("how.buyTitle"),
      steps: [t("how.buy1"), t("how.buy2"), t("how.buy3")],
    },
    {
      icon: MessageCircle,
      label: t("how.dealLabel"),
      title: t("how.dealTitle"),
      steps: [t("how.deal1"), t("how.deal2"), t("how.deal3")],
    },
  ];

  return (
    <section className="relative border-y border-accent/20 bg-secondary/40 burlap">
      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
          className="max-w-2xl"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
            {t("how.eyebrow")}
          </p>
          <h2 className="mt-2 font-heading text-3xl sm:text-4xl">{t("how.title")}</h2>
          <p className="mt-3 text-muted-foreground">{t("how.body")}</p>
        </motion.div>

        <Stagger className="mt-10 grid gap-5 md:grid-cols-2">
          {paths.map((p) => (
            <StaggerItem key={p.label}>
              <motion.div
                whileHover={{ y: -6 }}
                transition={{ type: "spring", stiffness: 280, damping: 20 }}
                className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-7 shadow-[0_20px_50px_-40px_rgba(26,22,20,0.6)]"
              >
                <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br from-amber-300/25 to-emerald-400/10 opacity-50 blur-2xl transition-opacity duration-500 group-hover:opacity-100" />
                <div className="relative flex items-center gap-3">
                  <motion.span
                    whileHover={{ rotate: [0, -8, 8, 0], scale: 1.1 }}
                    transition={{ duration: 0.5 }}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-primary to-[#2f7d4f] text-primary-foreground shadow-lg"
                  >
                    <p.icon className="h-5 w-5" strokeWidth={1.7} />
                  </motion.span>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    {p.label}
                  </span>
                </div>
                <h3 className="relative mt-5 font-heading text-2xl">{p.title}</h3>
                <ol className="relative mt-4 space-y-3">
                  {p.steps.map((s, i) => (
                    <li key={s} className="flex gap-3 text-sm text-muted-foreground">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-[11px] font-bold text-white shadow">
                        {i + 1}
                      </span>
                      {s}
                    </li>
                  ))}
                </ol>
              </motion.div>
            </StaggerItem>
          ))}
        </Stagger>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-8 flex flex-wrap gap-3"
        >
          <Button asChild className="rounded-full px-6">
            <Link to="/marketplace">
              {t("how.browse")} <ArrowRight className="ml-1.5 h-4 w-4" strokeWidth={1.8} />
            </Link>
          </Button>
          <Button asChild variant="outline" className="rounded-full px-6">
            <Link to="/pricing">{t("how.plans")}</Link>
          </Button>
        </motion.div>
      </div>
    </section>
  );
}