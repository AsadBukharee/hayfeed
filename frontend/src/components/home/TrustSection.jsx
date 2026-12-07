import { BadgeCheck, FileCheck2, Phone, Star } from "lucide-react";
import { motion } from "framer-motion";
import { useT } from "@/lib/i18n";
import { Stagger, StaggerItem, Reveal } from "@/components/home/motion";

export default function TrustSection() {
  const t = useT();

  const pillars = [
    { icon: Phone, title: t("trust.p1Title"), body: t("trust.p1Body") },
    { icon: FileCheck2, title: t("trust.p2Title"), body: t("trust.p2Body") },
    { icon: Star, title: t("trust.p3Title"), body: t("trust.p3Body") },
  ];

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <Reveal>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
            {t("trust.eyebrow")}
          </p>
          <h2 className="mt-2 font-heading text-3xl leading-tight sm:text-4xl">
            {t("trust.titlePre")}
            <span className="italic text-primary"> {t("trust.titleEm")}</span>
          </h2>
          <p className="mt-4 max-w-md text-muted-foreground">{t("trust.body")}</p>
          <div className="mt-7 inline-flex items-center gap-3 rounded-2xl border border-accent/40 bg-card px-5 py-4 shadow-sm">
            <span className="pulse-ring relative flex h-11 w-11 items-center justify-center rounded-full bg-accent/15 text-accent">
              <BadgeCheck className="relative h-7 w-7" strokeWidth={1.6} />
            </span>
            <div>
              <p className="font-heading text-lg leading-tight">{t("trust.badge")}</p>
              <p className="text-xs text-muted-foreground">{t("trust.badgeNote")}</p>
            </div>
          </div>
        </Reveal>

        <Stagger className="grid gap-4 sm:grid-cols-3">
          {pillars.map((p) => (
            <StaggerItem key={p.title}>
              <motion.div
                whileHover={{ y: -6 }}
                transition={{ type: "spring", stiffness: 280, damping: 20 }}
                className="h-full rounded-2xl border border-border/70 bg-card p-6 transition-colors hover:border-accent/50"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-accent/15 text-primary">
                  <p.icon className="h-5 w-5" strokeWidth={1.6} />
                </span>
                <h3 className="mt-4 font-heading text-xl">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.body}</p>
              </motion.div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}