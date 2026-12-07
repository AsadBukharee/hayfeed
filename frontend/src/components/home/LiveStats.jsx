import { useQuery } from "@tanstack/react-query";
import { Boxes, MapPin, ShoppingBag, Users } from "lucide-react";
import { Counter, Reveal } from "@/components/home/motion";
import { useT } from "@/lib/i18n";
import { getStats } from "@/lib/public.functions";

const COLUMNS = { 2: "", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4" };

// Live numbers from the marketplace itself. A figure that is still zero is left out rather
// than padded, and the band only appears once there is something true to show.
export default function LiveStats() {
  const t = useT();
  const { data } = useQuery({ queryKey: ["stats"], queryFn: getStats, staleTime: 5 * 60_000 });
  if (!data) return null;

  const stats = [
    { icon: Boxes, value: data.listings, label: t("stats.listings") },
    { icon: Users, value: data.sellers, label: t("stats.sellers") },
    { icon: MapPin, value: data.provinces, label: t("stats.provinces") },
    { icon: ShoppingBag, value: data.orders_delivered, label: t("stats.orders") },
  ].filter((s) => s.value > 0);
  if (stats.length < 2) return null;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
      <Reveal className="glow-field rounded-[2rem] p-2">
        <div className="glass-card rounded-[1.6rem] p-6 sm:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">{t("stats.eyebrow")}</p>
          <dl className={`mt-4 grid grid-cols-2 gap-5 ${COLUMNS[stats.length]}`}>
            {stats.map((s) => (
              <div key={s.label} className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
                  <s.icon className="h-5 w-5" strokeWidth={1.7} />
                </span>
                <div>
                  <dd className="font-heading text-3xl leading-none sm:text-4xl">
                    <Counter to={s.value} />
                  </dd>
                  <dt className="mt-1 text-xs text-muted-foreground">{s.label}</dt>
                </div>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-sm text-muted-foreground">{t("stats.tagline")}</p>
        </div>
      </Reveal>
    </section>
  );
}
