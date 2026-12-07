import { createFileRoute, notFound } from "@tanstack/react-router";
import { BadgeCheck, Crown, MapPin, MessageCircle, Phone, Ship } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";
import StarRating from "@/components/common/StarRating";
import ListingGrid from "@/components/marketplace/ListingGrid";
import ReviewsSection from "@/components/product/ReviewsSection";
import { dateLabel, whatsappLink } from "@/lib/format";
import { getSellerPage } from "@/lib/public.functions";

export const Route = createFileRoute("/_site/sellers/$sellerId")({
  loader: async ({ params }) => {
    const data = await getSellerPage({ data: { id: params.sellerId } });
    if (!data.seller) throw notFound();
    return data;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.seller?.business_name || "Seller"} — hayfeed.pk` },
      {
        name: "description",
        content: `Fodder listings from ${loaderData?.seller?.business_name || "a hayfeed.pk seller"} in ${loaderData?.seller?.city || "Pakistan"}.`,
      },
    ],
  }),
  component: SellerPage,
});

function SellerPage() {
  const { seller, listings, reviews } = Route.useLoaderData();
  const initials = (seller.business_name || "H").slice(0, 2).toUpperCase();

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="overflow-hidden rounded-3xl border border-border/70 bg-card">
        <div className="h-24 bg-primary burlap" />
        <div className="px-6 pb-7 sm:px-10">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-5">
            <div className="flex items-end gap-4">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border-4 border-card bg-secondary font-heading text-2xl text-primary">
                {seller.profile_image ? (
                  <Image src={seller.profile_image} alt={seller.business_name} className="h-full w-full object-cover" />
                ) : (
                  initials
                )}
              </div>
              <div className="pb-1">
                <h1 className="font-heading text-3xl leading-tight">{seller.business_name}</h1>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" strokeWidth={1.7} /> {seller.city}, {seller.province}
                  </span>
                  <span>Member since {dateLabel(seller.created_date)}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {seller.verified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-medium text-primary">
                  <BadgeCheck className="h-3.5 w-3.5" strokeWidth={2} /> Verified seller
                </span>
              )}
              {seller.plan === "premium" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-accent/20 px-3 py-1 text-[11px] font-medium text-foreground">
                  <Crown className="h-3.5 w-3.5" strokeWidth={1.9} /> Premium seller
                </span>
              )}
              {seller.export_ready && (
                <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-[11px] font-medium text-foreground/80">
                  <Ship className="h-3.5 w-3.5" strokeWidth={1.7} /> Export ready
                </span>
              )}
            </div>
          </div>

          <div className="mt-5 grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
            <div>
              {seller.bio && (
                <p className="max-w-2xl text-sm leading-relaxed text-foreground/80">{seller.bio}</p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
                <StarRating value={seller.rating_avg} size="md" showValue count={seller.review_count} />
                <span className="text-muted-foreground">
                  {listings.length} active listing{listings.length === 1 ? "" : "s"}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 lg:justify-end">
              <Button asChild className="rounded-full">
                <a
                  href={whatsappLink(
                    seller.whatsapp || seller.phone,
                    `Assalam o Alaikum ${seller.business_name}, I found you on hayfeed.pk and would like to ask about your fodder.`
                  )}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle className="mr-2 h-4 w-4" strokeWidth={1.8} /> WhatsApp
                </a>
              </Button>
              <Button asChild variant="outline" className="rounded-full">
                <a href={`tel:${(seller.phone || "").replace(/\s/g, "")}`}>
                  <Phone className="mr-2 h-4 w-4" strokeWidth={1.8} /> Call
                </a>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="font-heading text-2xl">Live listings</h2>
        <div className="mt-5">
          <ListingGrid items={listings} columns={3} />
        </div>
      </section>

      <ReviewsSection reviews={reviews} ratingAvg={seller.rating_avg} reviewCount={seller.review_count} />
    </div>
  );
}