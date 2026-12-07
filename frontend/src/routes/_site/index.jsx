import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import Hero from "@/components/home/Hero";
import LiveStats from "@/components/home/LiveStats";
import CategoryStrip from "@/components/home/CategoryStrip";
import HowItWorks from "@/components/home/HowItWorks";
import TrustSection from "@/components/home/TrustSection";
import ExportTeaser from "@/components/home/ExportTeaser";
import SellerCta from "@/components/home/SellerCta";
import ListingCard from "@/components/site/ListingCard";
import ListingGrid from "@/components/marketplace/ListingGrid";
import { Reveal, Stagger, StaggerItem } from "@/components/home/motion";
import { useT } from "@/lib/i18n";
import { getHomeData } from "@/lib/public.functions";

export const Route = createFileRoute("/_site/")({
  loader: async () => await getHomeData(),
  head: () => ({
    meta: [
      { title: "hayfeed.pk — Agricultural Hay & Fodder Marketplace in Pakistan" },
      {
        name: "description",
        content:
          "Buy and sell alfalfa, wheat straw, rice straw, silage and crop residues. Verified sellers across Pakistan, online ordering or direct WhatsApp trade.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const t = useT();
  const { categories, listings } = Route.useLoaderData();
  const featured = listings.slice(0, 4);

  return (
    <>
      <Hero categories={categories} activity={listings} />

      <LiveStats />

      <CategoryStrip categories={categories} />

      <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
              {t("home.freshFloor")}
            </p>
            <h2 className="mt-2 font-heading text-3xl sm:text-4xl">{t("home.latestListings")}</h2>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-all hover:gap-2.5 hover:text-accent"
          >
            {t("home.viewAll")} <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
          </Link>
        </Reveal>

        <div className="mt-8">
          {featured.length ? (
            <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((l) => (
                <StaggerItem key={l.id}>
                  <ListingCard listing={l} />
                </StaggerItem>
              ))}
            </Stagger>
          ) : (
            <ListingGrid items={[]} />
          )}
        </div>
      </section>

      <HowItWorks />
      <TrustSection />
      <ExportTeaser />
      <SellerCta />
    </>
  );
}