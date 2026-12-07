import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@/lib/server-fn";
import { createFileRoute, useParams } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";

import DashboardShell from "@/components/dashboard/DashboardShell";
import ListingForm from "@/components/seller/ListingForm";
import { getCategories } from "@/lib/public.functions";
import { db } from "@/api/client";

export const Route = createFileRoute("/_authed/listings/$listingId/edit")({
  head: () => ({ meta: [{ title: "Edit listing — hayfeed.pk" }] }),
  component: EditListingPage,
});

function EditListingPage() {
  const { listingId } = useParams({ from: "/_authed/listings/$listingId/edit" });
  const fetchCategories = useServerFn(getCategories);

  const { data: listing, isLoading } = useQuery({
    queryKey: ["listing-edit", listingId],
    queryFn: () => db.entities.Listing.get(listingId),
  });

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: () => fetchCategories(),
  });

  return (
    <DashboardShell section="seller" title="Edit listing" description="Update price, stock or details.">
      {isLoading || !categories ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading listing…
        </div>
      ) : (
        <ListingForm listing={listing} categories={categories} />
      )}
    </DashboardShell>
  );
}