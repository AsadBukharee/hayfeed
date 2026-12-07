import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PROVINCES } from "@/lib/format";

export default function FilterBar({ categories = [], search = {}, onChange, total }) {
  const [draft, setDraft] = useState({
    q: search.q || "",
    category: search.category || "",
    province: search.province || "",
    sort: search.sort || "newest",
    verified: !!search.verified,
    min: search.min ?? "",
    max: search.max ?? "",
  });

  const set = (key, value) => setDraft((d) => ({ ...d, [key]: value }));

  const apply = (e) => {
    e.preventDefault();
    onChange({
      q: draft.q.trim() || undefined,
      category: draft.category || undefined,
      province: draft.province || undefined,
      sort: draft.sort === "newest" ? undefined : draft.sort,
      verified: draft.verified || undefined,
      min: draft.min === "" ? undefined : Number(draft.min),
      max: draft.max === "" ? undefined : Number(draft.max),
    });
  };

  const reset = () => {
    setDraft({ q: "", category: "", province: "", sort: "newest", verified: false, min: "", max: "" });
    onChange({ q: undefined, category: undefined, province: undefined, sort: undefined, verified: undefined, min: undefined, max: undefined });
  };

  const field = "h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus:border-primary/50";

  return (
    <form onSubmit={apply} className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.8} /> Filters
        </span>
        {typeof total === "number" && (
          <span className="text-xs text-muted-foreground">{total} listings available</span>
        )}
        <button
          type="button"
          onClick={reset}
          className="ml-auto text-xs font-medium text-primary hover:underline"
        >
          Reset
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <input
          value={draft.q}
          onChange={(e) => set("q", e.target.value)}
          placeholder="Search product, seller, city…"
          className={`${field} lg:col-span-2`}
        />
        <select value={draft.category} onChange={(e) => set("category", e.target.value)} className={field}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug || c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select value={draft.province} onChange={(e) => set("province", e.target.value)} className={field}>
          <option value="">All provinces</option>
          {PROVINCES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select value={draft.sort} onChange={(e) => set("sort", e.target.value)} className={field}>
          <option value="newest">Newest first</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="rating">Best rated</option>
        </select>
        <div className="flex gap-2">
          <input
            value={draft.min}
            onChange={(e) => set("min", e.target.value)}
            inputMode="numeric"
            placeholder="Min Rs"
            className={field}
          />
          <input
            value={draft.max}
            onChange={(e) => set("max", e.target.value)}
            inputMode="numeric"
            placeholder="Max Rs"
            className={field}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox"
            checked={draft.verified}
            onChange={(e) => set("verified", e.target.checked)}
            className="h-4 w-4 accent-[#2D4739]"
          />
          Verified sellers only
        </label>
        <Button type="submit" size="sm" className="ml-auto rounded-full px-6">
          Apply filters
        </Button>
      </div>
    </form>
  );
}