import ListingCard from "@/components/site/ListingCard";
import EmptyState from "@/components/common/EmptyState";

export default function ListingGrid({ items = [], columns = 4 }) {
  if (!items.length) {
    return (
      <EmptyState
        title="No listings match this search"
        description="Try a different category, widen your price range, or clear the filters to see everything on the floor."
      />
    );
  }

  const cols =
    columns === 3
      ? "sm:grid-cols-2 lg:grid-cols-3"
      : "sm:grid-cols-2 lg:grid-cols-4";

  return (
    <div className={`grid gap-5 ${cols}`}>
      {items.map((listing) => (
        <ListingCard key={listing.id} listing={listing} />
      ))}
    </div>
  );
}