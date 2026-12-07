import { Link } from "@tanstack/react-router";
import { Wheat } from "lucide-react";
import { useT } from "@/lib/i18n";

export default function SiteFooter() {
  const t = useT();

  const columns = [
    {
      title: t("footer.colMarketplace"),
      links: [
        { to: "/marketplace", label: t("footer.browseAll") },
        { to: "/categories", label: t("nav.categories") },
        { to: "/export", label: t("footer.exportWholesale") },
        { to: "/pricing", label: t("footer.sellerPlans") },
      ],
    },
    {
      title: t("footer.colHay"),
      links: [
        { to: "/about", label: t("footer.aboutUs") },
        { to: "/contact", label: t("footer.contact") },
        { to: "/register", label: t("footer.becomeSeller") },
        { to: "/login", label: t("header.signin") },
      ],
    },
  ];

  return (
    <footer className="mt-24 border-t border-accent/25 bg-secondary/40 burlap">
      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1.1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Wheat className="h-4.5 w-4.5" strokeWidth={1.6} />
              </span>
              <span className="font-heading text-2xl leading-none">
                hayfeed<span className="text-accent">.</span>pk
              </span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              {t("footer.tagline")}
            </p>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground/70">
                {col.title}
              </h4>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      to={l.to}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground/70">
              {t("footer.getInTouch")}
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
              <li>{t("footer.location")}</li>
              <li>
                <a href="mailto:hello@hayfeed.pk" className="hover:text-foreground">
                  hello@hayfeed.pk
                </a>
              </li>
              <li>
                <Link to="/contact" className="hover:text-foreground">
                  {t("footer.sendMessage")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>{t("footer.copyright", { year: new Date().getFullYear() })}</p>
          <p>{t("footer.legal")}</p>
        </div>
      </div>
    </footer>
  );
}