import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BarChart3,
  Boxes,
  ClipboardList,
  ListTree,
  Loader2,
  MessageSquare,
  ShoppingBag,
  Store,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";

const MGMT = [
  { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/admin/listings", label: "Listings", icon: Boxes },
  { to: "/admin/orders", label: "Orders", icon: ClipboardList },
  { to: "/admin/customers", label: "Customers", icon: UserRound },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/sellers", label: "Sellers", icon: Store },
  { to: "/admin/inquiries", label: "Messages", icon: MessageSquare },
  { to: "/admin/subscriptions", label: "Subscriptions", icon: Wallet },
  { to: "/admin/categories", label: "Categories", icon: ListTree },
];

import AdminOnly from "@/components/admin/AdminOnly";
import DashboardShell from "@/components/dashboard/DashboardShell";
import StatCard from "@/components/dashboard/StatCard";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { dateLabel, money } from "@/lib/format";
import { db } from "@/api/client";

export const Route = createFileRoute("/_authed/admin/")({
  head: () => ({ meta: [{ title: "Admin — hayfeed.pk" }] }),
  component: AdminOverview,
});

const items = (res) => (Array.isArray(res) ? res : res?.items ?? []);

async function loadOverview() {
  const [listings, profiles, orders, inquiries, subscriptions] = await Promise.all([
    db.entities.Listing.list({ sort: "-created_date", limit: 200 }),
    db.entities.SellerProfile.list({ sort: "-created_date", limit: 200 }),
    db.entities.Order.list({ sort: "-created_date", limit: 200 }),
    db.entities.Inquiry.list({ sort: "-created_date", limit: 200 }),
    db.entities.Subscription.list({ sort: "-created_date", limit: 200 }),
  ]);
  return {
    listings: items(listings),
    profiles: items(profiles),
    orders: items(orders),
    inquiries: items(inquiries),
    subscriptions: items(subscriptions),
  };
}

function AdminOverview() {
  const { data, isLoading } = useQuery({ queryKey: ["admin-overview"], queryFn: loadOverview });

  const listings = data?.listings || [];
  const profiles = data?.profiles || [];
  const orders = data?.orders || [];
  const inquiries = data?.inquiries || [];
  const subscriptions = data?.subscriptions || [];

  const pendingListings = listings.filter((l) => l.status === "pending");
  const pendingSellers = profiles.filter((p) => p.verification_status === "pending");
  const newInquiries = inquiries.filter((q) => q.status === "new");
  const pendingSubs = subscriptions.filter((s) => s.status === "pending_payment");
  const revenue = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + (o.total || 0), 0);
  const subscriptionRevenue = subscriptions
    .filter((s) => s.payment_status === "paid")
    .reduce((sum, s) => sum + (s.price || 0), 0);

  return (
    <AdminOnly>
      <DashboardShell
        section="admin"
        title="Marketplace overview"
        description="Approvals, verification and revenue at a glance."
      >
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading platform data…
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Live listings" value={listings.filter((l) => l.status === "active").length} icon={Boxes} hint={`${pendingListings.length} awaiting approval`} />
              <StatCard label="Sellers" value={profiles.length} icon={Users} hint={`${profiles.filter((p) => p.verified).length} verified`} />
              <StatCard label="Orders" value={orders.length} icon={ShoppingBag} hint={money(revenue) + " order value"} />
              <StatCard label="Plan revenue" value={money(subscriptionRevenue)} icon={Wallet} tone="primary" hint={`${pendingSubs.length} pending`} />
            </div>

            <section className="mt-8 grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-border/70 bg-card p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-2xl">Listings to approve</h2>
                  <Link to="/admin/listings" className="text-sm text-primary hover:underline">
                    Manage
                  </Link>
                </div>
                <div className="mt-4 space-y-2">
                  {!pendingListings.length ? (
                    <p className="text-sm text-muted-foreground">Nothing waiting. The floor is clear.</p>
                  ) : (
                    pendingListings.slice(0, 5).map((l) => (
                      <div key={l.id} className="flex items-center justify-between gap-3 rounded-xl border border-border/60 px-3 py-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{l.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {l.seller_name} · {dateLabel(l.created_date)}
                          </p>
                        </div>
                        <StatusBadge status={l.status} />
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-border/70 bg-card p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-2xl">Verification queue</h2>
                  <Link to="/admin/sellers" className="text-sm text-primary hover:underline">
                    Review
                  </Link>
                </div>
                <div className="mt-4 space-y-2">
                  {!pendingSellers.length ? (
                    <p className="text-sm text-muted-foreground">No sellers waiting for verification.</p>
                  ) : (
                    pendingSellers.slice(0, 5).map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-border/60 px-3 py-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{p.business_name}</p>
                          <p className="text-xs text-muted-foreground">
                            {p.city} · {p.phone}
                          </p>
                        </div>
                        <StatusBadge status={p.verification_status} />
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>

            <section className="mt-6 grid gap-4 lg:grid-cols-3">
              <div className="rounded-2xl border border-border/70 bg-card p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  New enquiries
                </p>
                <p className="mt-2 font-heading text-3xl">{newInquiries.length}</p>
                <Button asChild variant="outline" size="sm" className="mt-3 rounded-full">
                  <Link to="/admin/inquiries">Open inbox</Link>
                </Button>
              </div>
              <div className="rounded-2xl border border-border/70 bg-card p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Pending plan payments
                </p>
                <p className="mt-2 font-heading text-3xl">{pendingSubs.length}</p>
                <Button asChild variant="outline" size="sm" className="mt-3 rounded-full">
                  <Link to="/admin/subscriptions">Review plans</Link>
                </Button>
              </div>
              <div className="rounded-2xl border border-border/70 bg-card p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Trial sellers
                </p>
                <p className="mt-2 font-heading text-3xl">
                  {profiles.filter((p) => p.plan_status === "trial").length}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Convert before the 2-month trial ends.</p>
              </div>
            </section>

            <section className="mt-6">
              <h2 className="font-heading text-2xl">Platform management</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {MGMT.map((m) => (
                  <Link
                    key={m.to}
                    to={m.to}
                    className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-4 transition-colors hover:border-accent/50"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <m.icon className="h-4 w-4" strokeWidth={1.7} />
                    </span>
                    <span className="text-sm font-medium">{m.label}</span>
                  </Link>
                ))}
              </div>
            </section>
          </>
        )}
      </DashboardShell>
    </AdminOnly>
  );
}