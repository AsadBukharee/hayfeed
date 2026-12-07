import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@/lib/server-fn";
import { Loader2 } from "lucide-react";
import FilterBar from "@/components/marketplace/FilterBar";
import ListingGrid from "@/components/marketplace/ListingGrid";
import { Button } from "@/components/ui/button";
import { getCategories, searchListings } from "@/lib/public.functions";

export const Route = createFileRoute("/_site/marketplace")({
  validateSearch: (s) => ({
    q: s.q || undefined,
    category: s.category || undefined,
    province: s.province || undefined,
    sort: s.sort || undefined,
    verified: s.verified === true || s.verified === "true" ? true : undefined,
    min: s.min ? Number(s.min) : undefined,
    max: s.max ? Number(s.max) : undefined,
  }),
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    const [result, categories] = await Promise.all([
      searchListings({ data: { ...deps, limit: 12 } }),
      getCategories(),
    ]);
    return { result, categories };
  },
  head: () => ({
    meta: [
      { title: "Browse fodder listings — hayfeed.pk Marketplace" },
      {
        name: "description",
        content:
          "Search alfalfa, wheat straw, rice straw, silage and crop residues from verified sellers across Pakistan. Compare bale prices and order online.",
      },
    ],
  }),
  component: MarketplacePage,
});

function MarketplacePage() {
  const { result, categories } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const fetchMore = useServerFn(searchListings);

  const [items, setItems] = useState(result.items);
  const [cursor, setCursor] = useState(result.next_cursor);
  const [hasMore, setHasMore] = useState(result.has_more);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setItems(result.items);
    setCursor(result.next_cursor);
    setHasMore(result.has_more);
  }, [result]);

  const applyFilters = (next) => {
    navigate({ to: "/marketplace", search: next });
  };

  const loadMore = async () => {
    setLoading(true);
    try {
      const res = await fetchMore({ data: { ...search, limit: 12, cursor } });
      setItems((prev) => [...prev, ...res.items]);
      setCursor(res.next_cursor);
      setHasMore(res.has_more);
    } finally {
      setLoading(false);
    }
  };

  const activeCategory = categories.find((c) => (c.slug || c.id) === search.category);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">The trade floor</p>
        <h1 className="mt-2 font-heading text-4xl sm:text-5xl">
          {activeCategory ? activeCategory.name : "All fodder listings"}
        </h1>
        <p className="mt-3 text-muted-foreground">
          Every lot below is listed by a real grower or trader. Order online, or contact the seller
          directly to negotiate.
        </p>
      </div>

      <div className="mt-8">
        <FilterBar
          key={JSON.stringify(search)}
          categories={categories}
          search={search}
          onChange={applyFilters}
          total={result.total}
        />
      </div>

      <div className="mt-8">
        <ListingGrid items={items} />
      </div>

      {hasMore && (
        <div className="mt-10 flex justify-center">
          <Button onClick={loadMore} disabled={loading} variant="outline" className="rounded-full px-8">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {loading ? "Loading" : "Load more listings"}
          </Button>
        </div>
      )}
    </div>
  );
}