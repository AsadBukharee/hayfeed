import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ChevronRight, Ship } from "lucide-react";
import ProductGallery from "@/components/product/ProductGallery";
import PurchasePanel from "@/components/product/PurchasePanel";
import SellerContactCard from "@/components/product/SellerContactCard";
import ProductSpecs from "@/components/product/ProductSpecs";
import ReviewsSection from "@/components/product/ReviewsSection";
import ListingGrid from "@/components/marketplace/ListingGrid";
import { getListingPage } from "@/lib/public.functions";

export const Route = createFileRoute("/_site/products/$productId")({
  loader: async ({ params }) => {
    const data = await getListingPage({ data: { id: params.productId } });
    if (!data.listing) throw notFound();
    return data;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.listing?.title || "Listing"} — hayfeed.pk` },
      {
        name: "description",
        content:
          (loaderData?.listing?.description || "").slice(0, 155) ||
          "Agricultural fodder listing on hayfeed.pk",
      },
    ],
  }),
  component: ProductPage,
});

function ProductPage() {
  const { listing, seller, reviews, related } = Route.useLoaderData();

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <Link to="/marketplace" className="hover:text-foreground">
          Marketplace
        </Link>
        <ChevronRight className="h-3 w-3" />
        <Link to="/marketplace" search={{ category: listing.category_slug }} className="hover:text-foreground">
          {listing.category_name}
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground/70">{listing.title}</span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
        <div>
          <ProductGallery images={listing.images || []} title={listing.title} />

          <div className="mt-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/70">
                {listing.category_name}
              </span>
              {listing.export_available && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-[11px] font-medium text-primary-foreground">
                  <Ship className="h-3 w-3" strokeWidth={1.8} /> Export ready
                </span>
              )}
            </div>
            <h1 className="mt-3 font-heading text-3xl leading-tight sm:text-4xl">{listing.title}</h1>
            <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-foreground/80">
              {listing.description}
            </p>
            {listing.quality_details && (
              <div className="mt-5 rounded-2xl border border-accent/30 bg-secondary/40 p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
                  Quality & specifications
                </p>
                <p className="mt-2 text-sm leading-relaxed text-foreground/80">
                  {listing.quality_details}
                </p>
              </div>
            )}
          </div>

          <div className="mt-8">
            <h2 className="mb-3 font-heading text-2xl">Specification sheet</h2>
            <ProductSpecs listing={listing} />
          </div>

          <ReviewsSection
            reviews={reviews}
            ratingAvg={listing.rating_avg}
            reviewCount={listing.review_count}
          />
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <PurchasePanel listing={listing} />
          <SellerContactCard listing={listing} seller={seller} />
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="font-heading text-2xl sm:text-3xl">More {listing.category_name.toLowerCase()}</h2>
          <div className="mt-6">
            <ListingGrid items={related} />
          </div>
        </section>
      )}
    </div>
  );
}