import { useState } from "react";
import { useServerFn } from "@/lib/server-fn";
import { Loader2, Star, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Image } from "@/components/ui/image";
import { submitReview } from "@/lib/order.functions";
import { uploadImage } from "@/api/client";

export default function ReviewDialog({ open, onOpenChange, order, item, onDone }) {
  const submit = useServerFn(submitReview);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [photos, setPhotos] = useState([]);
  const [busy, setBusy] = useState(false);

  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const { file_url } = await uploadImage(file);
    setPhotos((p) => [...p, file_url].slice(0, 4));
  };

  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await submit({
        data: {
          orderId: order.id,
          listingId: item.listing_id,
          rating,
          comment,
          photos,
        },
      });
      toast.success("Thanks — your review is live.");
      onOpenChange(false);
      onDone?.();
    } catch (error) {
      toast.error(error?.message || "Could not post your review.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">Review your purchase</DialogTitle>
          <DialogDescription>{item?.title}</DialogDescription>
        </DialogHeader>

        <form onSubmit={send} className="space-y-4">
          <div>
            <Label>Rating</Label>
            <div className="mt-1.5 flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  aria-label={`${n} star`}
                  className="p-0.5"
                >
                  <Star
                    className={`h-7 w-7 ${n <= rating ? "fill-[#C5A059] text-[#C5A059]" : "text-border"}`}
                    strokeWidth={1.4}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="rv-comment">Your experience</Label>
            <Textarea
              id="rv-comment"
              rows={4}
              required
              minLength={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Quality, weight, delivery — what should other buyers know?"
            />
          </div>

          <div>
            <Label>Photos (optional)</Label>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              {photos.map((src, i) => (
                <Image
                  key={i}
                  src={src}
                  alt={`Upload ${i + 1}`}
                  className="h-14 w-16 rounded-lg object-cover"
                />
              ))}
              <label className="flex h-14 w-16 cursor-pointer items-center justify-center rounded-lg border border-dashed border-border text-muted-foreground hover:border-accent">
                <Upload className="h-4 w-4" />
                <input type="file" accept="image/*" className="hidden" onChange={upload} />
              </label>
            </div>
          </div>

          <Button type="submit" disabled={busy} className="w-full rounded-full">
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Post review
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}