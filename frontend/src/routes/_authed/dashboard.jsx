import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@/lib/server-fn";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, MessageSquare, Package, ShoppingBasket, Store } from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import StatCard from "@/components/dashboard/StatCard";
import OrdersTable from "@/components/dashboard/OrdersTable";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import { useCart } from "@/lib/cart";
import { dateLabel, money, prettyStatus } from "@/lib/format";
import { getBuyerOrders } from "@/lib/order.functions";

export const Route = createFileRoute("/_authed/dashboard")({
  head: () => ({ meta: [{ title: "My dashboard — hayfeed.pk" }] }),
  component: BuyerDashboard,
});

function BuyerDashboard() {
  const { user } = useAuth();
  const { count } = useCart();
  const fetchOrders = useServerFn(getBuyerOrders);
  const { data, isLoading } = useQuery({
    queryKey: ["buyer-orders"],
    queryFn: () => fetchOrders(),
  });

  const orders = data?.orders || [];
  const inquiries = data?.inquiries || [];
  const delivered = orders.filter((o) => o.status === "delivered").length;
  const spend = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + (o.total || 0), 0);

  return (
    <DashboardShell
      section="buyer"
      title={`Assalam o Alaikum${user?.full_name ? `, ${user.full_name.split(" ")[0]}` : ""}`}
      description="Your orders, enquiries and saved basket in one place."
      actions={
        <Button asChild className="rounded-full">
          <Link to="/marketplace">Find fodder</Link>
        </Button>
      }
    >
      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading your dashboard…
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Orders placed" value={orders.length} icon={Package} />
            <StatCard label="Delivered" value={delivered} icon={Package} />
            <StatCard label="In basket" value={count} icon={ShoppingBasket} />
            <StatCard label="Total spend" value={money(spend)} tone="primary" />
          </div>

          <section className="mt-8">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-2xl">Recent orders</h2>
              <Link to="/orders" className="text-sm text-primary hover:underline">
                All orders
              </Link>
            </div>
            <div className="mt-4">
              <OrdersTable orders={orders.slice(0, 5)} />
            </div>
          </section>

          <section className="mt-8">
            <h2 className="font-heading text-2xl">Your enquiries</h2>
            <div className="mt-4 space-y-3">
              {!inquiries.length ? (
                <div className="rounded-2xl border border-dashed border-border bg-card/60 p-6 text-sm text-muted-foreground">
                  No enquiries yet. Open any listing to message the seller, request a sample or ask
                  about export volumes.
                </div>
              ) : (
                inquiries.slice(0, 6).map((q) => (
                  <div key={q.id} className="rounded-2xl border border-border/70 bg-card p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                        <MessageSquare className="h-3.5 w-3.5 text-accent" strokeWidth={1.8} />
                        {q.listing_title || prettyStatus(q.type)}
                      </span>
                      <span className="ml-auto text-xs text-muted-foreground">
                        {dateLabel(q.created_date)}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{q.message}</p>
                    <p className="mt-1.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                      {prettyStatus(q.status)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="mt-8 rounded-2xl border border-accent/40 bg-secondary/40 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-heading text-2xl">Have a harvest to sell?</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Open a seller profile and list your bales — the first two months are free.
                </p>
              </div>
              <Button asChild variant="outline" className="rounded-full">
                <Link to="/seller">
                  <Store className="mr-2 h-4 w-4" strokeWidth={1.7} /> Become a seller
                </Link>
              </Button>
            </div>
          </section>
        </>
      )}
    </DashboardShell>
  );
}