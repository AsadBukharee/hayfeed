import { Link } from "@tanstack/react-router";
import { BadgeCheck, MapPin, Ship, Truck } from "lucide-react";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import { money, unitLabel } from "@/lib/format";


export default function ListingCard({ listing }) {
  const image = listing.images?.[0];
  const waNumber = (listing.seller_whatsapp || "").replace(/[^0-9]/g, "");

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card transition-shadow duration-300 hover:shadow-[0_18px_45px_-28px_rgba(26,22,20,0.45)]">
      <Link
        to="/products/$productId"
        params={{ productId: listing.id }}
        className="relative block aspect-[4/3] overflow-hidden bg-secondary"
      >
        <Image
          src={image}
          alt={listing.title}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {listing.seller_verified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF7EC]/95 px-2.5 py-1 text-[11px] font-medium text-primary shadow-sm">
              <BadgeCheck className="h-3.5 w-3.5" strokeWidth={2} /> Verified
            </span>
          )}
          {listing.export_available && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-foreground shadow-sm">
              <Ship className="h-3.5 w-3.5" strokeWidth={1.8} /> Export
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {listing.category_name}
        </p>
        <Link
          to="/products/$productId"
          params={{ productId: listing.id }}
          className="mt-1.5 line-clamp-2 font-heading text-xl leading-snug hover:text-primary"
        >
          {listing.title}
        </Link>

        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="font-heading text-2xl text-foreground">{money(listing.unit_price)}</span>
          <span className="text-xs text-muted-foreground">/ {unitLabel(listing.unit)}</span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {listing.bale_weight_kg && <span>{listing.bale_weight_kg} kg bale</span>}
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" strokeWidth={1.7} /> {listing.city}
          </span>
          {listing.delivery_available && (
            <span className="inline-flex items-center gap-1">
              <Truck className="h-3.5 w-3.5" strokeWidth={1.7} /> Delivery
            </span>
          )}
        </div>

        <p className="mt-3 truncate text-xs text-muted-foreground">
          {listing.seller_name} · min {listing.min_order_quantity}{" "}
          {unitLabel(listing.unit, listing.min_order_quantity)}
        </p>

        <div className="mt-4 flex gap-2 border-t border-border/70 pt-3.5">
          <Button asChild size="sm" className="flex-1">
            <Link to="/products/$productId" params={{ productId: listing.id }}>
              View & order
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="flex-1 border-accent/60 text-foreground hover:bg-accent/10"
          >
            {waNumber ? (
              <a
                href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                  `Assalam o Alaikum, I'm interested in "${listing.title}" on hayfeed.pk.`
                )}`}
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp
              </a>
            ) : (
              <Link to="/products/$productId" params={{ productId: listing.id }}>
                Contact seller
              </Link>
            )}
          </Button>
        </div>
      </div>
    </article>
  );
}