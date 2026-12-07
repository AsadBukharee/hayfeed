import { useState } from "react";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

export default function ProductGallery({ images = [], title }) {
  const gallery = images.length ? images : [""];
  const [active, setActive] = useState(0);

  return (
    <div>
      <div className="overflow-hidden rounded-2xl border border-border/70 bg-secondary">
        <Image
          src={gallery[active]}
          alt={title}
          className="aspect-[4/3] w-full object-cover"
          fittingType="fill"
        />
      </div>
      {gallery.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
          {gallery.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setActive(i)}
              className={cn(
                "h-20 w-24 shrink-0 overflow-hidden rounded-xl border-2",
                i === active ? "border-accent" : "border-transparent opacity-70 hover:opacity-100"
              )}
            >
              <Image src={src} alt={`${title} view ${i + 1}`} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}