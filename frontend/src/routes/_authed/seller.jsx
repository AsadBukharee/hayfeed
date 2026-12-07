import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@/lib/server-fn";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, Boxes, Eye, Inbox, Loader2, Plus, ShoppingBag } from "lucide-react";
import { toast } from "sonner";

import DashboardShell from "@/components/dashboard/DashboardShell";
import StatCard from "@/components/dashboard/StatCard";
import PlanCard from "@/components/seller/PlanCard";
import SellerListings from "@/components/seller/SellerListings";
import SellerOrders from "@/components/seller/SellerOrders";
import SellerInquiries from "@/components/seller/SellerInquiries";
import StatusBadge from "@/components/common/StatusBadge";
import StarRating from "@/components/common/StarRating";
import { Button } from "@/components/ui/button";
import { getSellerWorkspace, setListingStatus } from "@/lib/seller.functions";
import { updateOrderStatus } from "@/lib/order.functions";
import { db } from "@/api/client";

export const Route = createFileRoute("/_authed/seller")({
  head: () => ({ meta: [{ title: "Seller dashboard — hayfeed.pk" }] }),
  component: SellerDashboard,
});


function SellerDashboard() {
  const queryClient = useQueryClient();
  const fetchWorkspace = useServerFn(getSellerWorkspace);
  const changeListing = useServerFn(setListingStatus);
  const changeOrder = useServerFn(updateOrderStatus);
  const [busyId, setBusyId] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["seller-workspace"],
    queryFn: () => fetchWorkspace(),
  });


  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["seller-workspace"] });
  };

  const onListingAction = async (id, action) => {
    if (action === "delete" && !window.confirm("Delete this listing permanently?")) return;
    setBusyId(id);
    try {
      await changeListing({ data: { id, action } });
      toast.success(
        action === "delete" ? "Listing deleted" : action === "pause" ? "Listing paused" : "Listing is live"
      );
      refresh();
    } catch (error) {
      toast.error(error?.message || "Could not update the listing.");
    } finally {
      setBusyId(null);
    }
  };

  const onOrderAdvance = async (orderId, status) => {
    setBusyId(orderId);
    try {
      await changeOrder({ data: { orderId, status } });
      toast.success("Order updated");
      refresh();
    } catch (error) {
      toast.error(error?.message || "Could not update the order.");
    } finally {
      setBusyId(null);
    }
  };

  const onInquiryMark = async (id, status) => {
    setBusyId(id);
    try {
      await db.entities.Inquiry.update(id, { status });
      refresh();
    } catch (error) {
      toast.error(error?.message || "Could not update the enquiry.");
    } finally {
      setBusyId(null);
    }
  };

  if (isLoading) {
    return (
      <DashboardShell section="seller" title="Seller dashboard">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading your workspace…
        </div>
      </DashboardShell>
    );
  }

  const profile = data?.profile;
  const listings = data?.listings || [];
  const orders = data?.orders || [];
  const inquiries = data?.inquiries || [];
  const reviews = data?.reviews || [];

  if (!profile) {
    return (
      <DashboardShell section="seller" title="Start selling on hayfeed.pk">
        <div className="rounded-2xl border border-border/70 bg-card p-8">
          <h2 className="font-heading text-2xl">Set up your farm profile first</h2>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Buyers need to know who they are dealing with. Add your business name, phone and location,
            and your free 2-month trial starts straight away.
          </p>
          <Button asChild className="mt-5 rounded-full px-6">
            <Link to="/profile">Create seller profile</Link>
          </Button>
        </div>
      </DashboardShell>
    );
  }

  const activeCount = listings.filter((l) => l.status === "active").length;
  const limit = data?.listing_limit || 5;
  const newInquiries = inquiries.filter((q) => q.status === "new").length;
  const openOrders = orders.filter((o) => !["delivered", "cancelled", "returned"].includes(o.status)).length;
  const views = listings.reduce((sum, l) => sum + (l.views || 0), 0);

  return (
    <DashboardShell
      section="seller"
      title={profile.business_name}
      description={`${profile.city}, ${profile.province} · ${activeCount} live listing${activeCount === 1 ? "" : "s"}`}
      actions={
        <Button asChild className="rounded-full">
          <Link to="/listings/new">
            <Plus className="mr-1.5 h-4 w-4" strokeWidth={2} /> New listing
          </Link>
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Live listings" value={activeCount} icon={Boxes} hint={`${listings.length} total`} />
        <StatCard label="Open orders" value={openOrders} icon={ShoppingBag} />
        <StatCard label="New enquiries" value={newInquiries} icon={Inbox} />
        <StatCard label="Listing views" value={views} icon={Eye} tone="primary" />
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <PlanCard profile={profile} activeCount={activeCount} limit={limit} />
        <div className="rounded-2xl border border-border/70 bg-card p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Verification
          </p>
          <div className="mt-2 flex items-center gap-2">
            <StatusBadge status={profile.verification_status} />
            {profile.verified && (
              <span className="inline-flex items-center gap-1 text-xs text-primary">
                <BadgeCheck className="h-3.5 w-3.5" /> Badge shown on listings
              </span>
            )}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            {profile.verification_status === "verified"
              ? "Your phone and business details are verified. Buyers see the verified badge on every listing."
              : profile.verification_status === "pending"
                ? "Our team is reviewing your details. You will be badged once approved."
                : profile.verification_status === "rejected"
                  ? profile.verification_note || "Verification was not approved. Contact support to re-submit."
                  : "Add your phone and business details to apply for verification."}
          </p>
          <div className="mt-4 flex items-center gap-2">
            <StarRating value={profile.rating_avg} showValue count={profile.review_count} />
          </div>
          <Button asChild variant="outline" className="mt-4 w-full rounded-full">
            <Link to="/profile">Update farm details</Link>
          </Button>
        </div>
      </div>

      <section className="mt-9">
        <h2 className="font-heading text-2xl">Your listings</h2>
        <div className="mt-4">
          <SellerListings listings={listings} onAction={onListingAction} busyId={busyId} />
        </div>
      </section>

      <section className="mt-9">
        <h2 className="font-heading text-2xl">Orders</h2>
        <div className="mt-4">
          <SellerOrders orders={orders} onAdvance={onOrderAdvance} busyId={busyId} />
        </div>
      </section>

      <section className="mt-9">
        <h2 className="font-heading text-2xl">Enquiries</h2>
        <div className="mt-4">
          <SellerInquiries inquiries={inquiries} onMark={onInquiryMark} busyId={busyId} />
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="mt-9">
          <h2 className="font-heading text-2xl">Latest reviews</h2>
          <div className="mt-4 space-y-3">
            {reviews.slice(0, 4).map((r) => (
              <div key={r.id} className="rounded-2xl border border-border/70 bg-card p-4">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium">{r.buyer_name}</p>
                  <StarRating value={r.rating} />
                </div>
                <p className="mt-1.5 text-sm text-muted-foreground">{r.comment}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </DashboardShell>
  );
}