import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export default function StarRating({ value = 0, size = "sm", showValue = false, count }) {
  const px = size === "lg" ? "h-5 w-5" : size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-flex">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            className={cn(px, n <= Math.round(value) ? "fill-[#C5A059] text-[#C5A059]" : "text-border")}
            strokeWidth={1.5}
          />
        ))}
      </span>
      {showValue && <span className="text-xs text-muted-foreground">{(value || 0).toFixed(1)}</span>}
      {typeof count === "number" && <span className="text-xs text-muted-foreground">({count})</span>}
    </span>
  );
}