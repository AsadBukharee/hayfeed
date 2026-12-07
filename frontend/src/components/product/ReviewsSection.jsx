import { BadgeCheck, Camera } from "lucide-react";
import { Image } from "@/components/ui/image";
import StarRating from "@/components/common/StarRating";
import { dateLabel } from "@/lib/format";

export default function ReviewsSection({ reviews = [], ratingAvg = 0, reviewCount = 0 }) {
  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl">Buyer feedback</h2>
          <div className="mt-1.5 flex items-center gap-2">
            <StarRating value={ratingAvg} size="md" showValue count={reviewCount} />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Only buyers with a delivered order can leave a verified review.
        </p>
      </div>

      {!reviews.length ? (
        <p className="mt-6 rounded-2xl border border-dashed border-border bg-card/60 px-5 py-8 text-sm text-muted-foreground">
          No reviews on this listing yet.
        </p>
      ) : (
        <div className="mt-6 space-y-4">
          {reviews.map((r) => (
            <article key={r.id} className="rounded-2xl border border-border/70 bg-card p-5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{r.buyer_name || "Verified buyer"}</p>
                {r.verified_purchase && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                    <BadgeCheck className="h-3 w-3" strokeWidth={2.2} /> Verified purchase
                  </span>
                )}
                <span className="ml-auto text-xs text-muted-foreground">{dateLabel(r.created_date)}</span>
              </div>
              <div className="mt-1.5">
                <StarRating value={r.rating} />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-foreground/85">{r.comment}</p>
              {r.photos?.length ? (
                <div className="mt-3 flex gap-2">
                  {r.photos.map((src, i) => (
                    <Image
                      key={i}
                      src={src}
                      alt={`Review photo ${i + 1}`}
                      className="h-16 w-20 rounded-lg object-cover"
                    />
                  ))}
                </div>
              ) : (
                <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Camera className="h-3 w-3" strokeWidth={1.7} /> No photos with this review
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}