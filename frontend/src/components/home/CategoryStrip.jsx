import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { Image } from "@/components/ui/image";
import { useI18n } from "@/lib/i18n";
import { Stagger, StaggerItem } from "@/components/home/motion";

export default function CategoryStrip({ categories = [] }) {
  const { t, lang } = useI18n();
  if (!categories.length) return null;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
            {t("categories.eyebrow")}
          </p>
          <h2 className="mt-2 font-heading text-3xl sm:text-4xl">{t("categories.title")}</h2>
        </div>
        <Link
          to="/categories"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-all hover:gap-2.5 hover:text-accent"
        >
          {t("categories.all")} <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
        </Link>
      </div>

      <div className="glow-field -mx-2 mt-8 rounded-[2rem] p-2">
        <Stagger className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
          {categories.map((c) => {
            const urdu = lang === "ur" && c.name_urdu;
            return (
              <StaggerItem key={c.id}>
                <motion.div whileHover={{ y: -8 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
                  <Link
                    to="/marketplace"
                    search={{ category: c.slug }}
                    className="glass-card group relative block overflow-hidden rounded-3xl"
                  >
                    <div className="relative aspect-square">
                      <div className="absolute inset-[14%] rounded-full bg-gradient-to-br from-amber-200/60 to-emerald-200/50 blur-xl transition-opacity duration-500 group-hover:opacity-100 sm:opacity-70" />
                      <Image
                        src={c.image}
                        alt=""
                        className="relative h-full w-full object-cover transition-transform duration-500 group-hover:-rotate-3 group-hover:scale-110"
                      />
                    </div>
                    <div className="px-3.5 pb-4 text-center">
                      <p className="font-heading text-lg leading-tight">{urdu ? c.name_urdu : c.name}</p>
                      {!urdu && c.name_urdu ? (
                        <p className="mt-0.5 text-xs text-accent" dir="rtl" lang="ur">
                          {c.name_urdu}
                        </p>
                      ) : null}
                    </div>
                  </Link>
                </motion.div>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}
