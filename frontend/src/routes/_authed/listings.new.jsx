import { createFileRoute } from "@tanstack/react-router";
import DashboardShell from "@/components/dashboard/DashboardShell";
import ListingForm from "@/components/seller/ListingForm";
import { getCategories } from "@/lib/public.functions";

export const Route = createFileRoute("/_authed/listings/new")({
  head: () => ({ meta: [{ title: "New listing — hayfeed.pk" }] }),
  loader: async () => ({ categories: await getCategories() }),
  component: NewListingPage,
});

function NewListingPage() {
  const { categories } = Route.useLoaderData();
  return (
    <DashboardShell
      section="seller"
      title="Create a listing"
      description="Describe the lot clearly — bale weight, moisture and transport decide most fodder deals."
    >
      <ListingForm categories={categories} />
    </DashboardShell>
  );
}