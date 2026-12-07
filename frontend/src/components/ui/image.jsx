import * as React from "react";
import { Wheat } from "lucide-react";
import { assetUrl } from "@/api/client";
import { cn } from "@/lib/utils";

// The site's own 3D renders have no background: they are shown whole, never cropped like a photo.
export const isCutout = (src) => typeof src === "string" && src.startsWith("/img/3d/");

/**
 * <img> that never shows a broken-image icon: a missing or failed source renders a quiet
 * branded placeholder with the same box, so cards keep their shape.
 */
const Image = React.forwardRef(({ src: source, alt = "", className, loading = "lazy", ...props }, ref) => {
  const src = assetUrl(source);
  const [failedSrc, setFailedSrc] = React.useState(null);

  if (!src || failedSrc === src) {
    return (
      <span
        role="img"
        aria-label={alt}
        className={cn("flex items-center justify-center bg-secondary text-primary/30", className)}
      >
        <Wheat className="h-1/4 max-h-12 w-1/4 max-w-12" strokeWidth={1.2} aria-hidden="true" />
      </span>
    );
  }
  return (
    <img
      ref={ref}
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      className={cn(className, isCutout(source) && "cutout-shadow object-contain p-[7%]")}
      onError={() => setFailedSrc(src)}
      {...props}
    />
  );
});
Image.displayName = "Image";

export { Image };
