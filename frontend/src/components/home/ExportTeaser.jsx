import { Link } from "@tanstack/react-router";
import { ArrowRight, Container, Ship } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { Reveal } from "@/components/home/motion";

export default function ExportTeaser() {
  const t = useT();
  const points = [t("export.li1"), t("export.li2"), t("export.li3"), t("export.li4")];

  return (
    <section className="mx-auto w-full max-w-7xl px-4 pb-4 sm:px-6 lg:px-8">
      <Reveal>
        <div className="group grid overflow-hidden rounded-3xl border border-border/70 bg-card lg:grid-cols-2">
          <div className="meadow relative min-h-[300px] overflow-hidden lg:min-h-[400px]">
            <div className="sun-rays absolute inset-0" />
            <div className="glass-floor absolute inset-x-0 bottom-0 h-[30%]" />
            <img
              src="/img/3d/export-stack.webp"
              alt="Baled rice straw on a pallet beside a shipping container"
              width="1000"
              height="1000"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-contain p-6 drop-shadow-[0_24px_22px_rgba(30,70,45,0.28)] transition-transform duration-700 group-hover:scale-105"
            />
            <span className="glass-screen absolute left-5 top-5 inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium text-[#173d2a]">
              <Container className="h-4 w-4 text-amber-600" strokeWidth={1.7} /> {t("export.li1")}
            </span>
          </div>
          <div className="flex flex-col justify-center p-8 sm:p-12">
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              <Ship className="h-3.5 w-3.5" strokeWidth={1.8} /> {t("export.eyebrow")}
            </span>
            <h2 className="mt-5 font-heading text-3xl leading-tight sm:text-4xl">{t("export.title")}</h2>
            <p className="mt-4 text-muted-foreground">{t("export.body")}</p>
            <ul className="mt-6 grid gap-2 text-sm text-foreground/80 sm:grid-cols-2">
              {points.map((p) => (
                <li key={p} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" /> {p}
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <Button asChild className="group/btn rounded-full px-6">
                <Link to="/export">
                  {t("export.enter")}{" "}
                  <ArrowRight className="ml-1.5 h-4 w-4 transition-transform group-hover/btn:translate-x-1" strokeWidth={1.8} />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
