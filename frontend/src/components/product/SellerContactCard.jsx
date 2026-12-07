import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, Flag, MapPin, MessageCircle, Phone, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import StarRating from "@/components/common/StarRating";
import InquiryDialog from "@/components/product/InquiryDialog";
import { whatsappLink } from "@/lib/format";

export default function SellerContactCard({ listing, seller }) {
  const [dialog, setDialog] = useState(null);

  return (
    <div className="mt-5 rounded-2xl border border-border/70 bg-card p-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        Sold by
      </p>
      <div className="mt-2 flex items-start justify-between gap-3">
        <div>
          <Link
            to="/sellers/$sellerId"
            params={{ sellerId: listing.seller_profile_id }}
            className="font-heading text-xl hover:text-primary"
          >
            {listing.seller_name}
          </Link>
          <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" strokeWidth={1.7} /> {listing.city}, {listing.province}
          </p>
        </div>
        {listing.seller_verified && (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
            <BadgeCheck className="h-3.5 w-3.5" strokeWidth={2} /> Verified
          </span>
        )}
      </div>

      {seller?.rating_avg ? (
        <div className="mt-3 flex items-center gap-2">
          <StarRating value={seller.rating_avg} showValue count={seller.review_count} />
          <span className="text-xs text-muted-foreground">seller rating</span>
        </div>
      ) : (
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Star className="h-3.5 w-3.5" strokeWidth={1.6} /> No reviews yet
        </p>
      )}

      <div className="mt-5 grid gap-2">
        <Button asChild className="w-full rounded-full bg-[#2D4739] hover:bg-[#25402f]">
          <a
            href={whatsappLink(
              listing.seller_whatsapp || listing.seller_phone,
              `Assalam o Alaikum, I saw "${listing.title}" on hayfeed.pk and would like to discuss price and quantity.`
            )}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle className="mr-2 h-4 w-4" strokeWidth={1.8} /> WhatsApp the seller
          </a>
        </Button>
        <Button asChild variant="outline" className="w-full rounded-full">
          <a href={`tel:${(listing.seller_phone || "").replace(/\s/g, "")}`}>
            <Phone className="mr-2 h-4 w-4" strokeWidth={1.8} /> Call{" "}
            {listing.seller_phone || "the seller"}
          </a>
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" className="rounded-full" onClick={() => setDialog("product")}>
            Enquire
          </Button>
          <Button variant="secondary" className="rounded-full" onClick={() => setDialog("sample")}>
            Request sample
          </Button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setDialog("report")}
        className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-destructive"
      >
        <Flag className="h-3 w-3" strokeWidth={1.8} /> Report this listing
      </button>

      <InquiryDialog
        open={!!dialog}
        onOpenChange={(v) => setDialog(v ? dialog : null)}
        listing={listing}
        type={dialog || "product"}
      />
    </div>
  );
}