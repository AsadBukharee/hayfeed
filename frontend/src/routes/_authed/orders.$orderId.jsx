import { useState } from "react";
import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@/lib/server-fn";
import { ArrowLeft, Loader2, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import StatusBadge from "@/components/common/StatusBadge";
import OrderTimeline from "@/components/orders/OrderTimeline";
import ReviewDialog from "@/components/orders/ReviewDialog";
import { useAuth } from "@/lib/AuthContext";
import { dateLabel, money, prettyStatus, unitLabel, whatsappLink } from "@/lib/format";
import { updateOrderStatus } from "@/lib/order.functions";
import { db } from "@/api/client";

export const Route = createFileRoute("/_authed/orders/$orderId")({
  head: () => ({ meta: [{ title: "Order — hayfeed.pk" }] }),
  component: OrderDetailPage,
});

const SELLER_NEXT = { pending: "confirmed", confirmed: "preparing", preparing: "shipped", shipped: "delivered" };

function OrderDetailPage() {
  const { orderId } = useParams({ from: "/_authed/orders/$orderId" });
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const changeStatus = useServerFn(updateOrderStatus);
  const [busy, setBusy] = useState(false);
  const [reviewItem, setReviewItem] = useState(null);

  const { data: order, isLoading } = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => db.entities.Order.get(orderId),
  });

  const { data: myReviews } = useQuery({
    queryKey: ["order-reviews", orderId],
    queryFn: () => db.entities.Review.filter({ order_id: orderId, buyer_id: user?.id }, { limit: 20 }),
    enabled: !!user?.id,
  });

  const reviewed = (Array.isArray(myReviews) ? myReviews : myReviews?.items ?? []).map((r) => r.listing_id);

  const act = async (status, note) => {
    setBusy(true);
    try {
      await changeStatus({ data: { orderId, status, note } });
      toast.success(`Order marked ${prettyStatus(status).toLowerCase()}`);
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["buyer-orders"] });
      queryClient.invalidateQueries({ queryKey: ["seller-workspace"] });
    } catch (error) {
      toast.error(error?.message || "Could not update this order.");
    } finally {
      setBusy(false);
    }
  };

  const requestReturn = () => {
    const reason = window.prompt("Tell the seller what went wrong with this delivery:");
    if (reason) act("return_requested", reason);
  };

  const decline = () => {
    const reason = window.prompt("Tell the buyer why you cannot fulfil this order:");
    if (reason) act("cancelled", reason);
  };

  const cancel = () => {
    if (!window.confirm("Cancel this order? The seller will be notified.")) return;
    act("cancelled", "Cancelled by buyer");
  };

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-4xl items-center gap-2 px-4 py-16 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading order…
      </div>
    );
  }

  if (!order) {
    return <div className="mx-auto max-w-4xl px-4 py-16">This order could not be found.</div>;
  }

  const isBuyer = order.buyer_id === user?.id;
  const isSeller = order.seller_user_id === user?.id;
  const nextStatus = SELLER_NEXT[order.status];

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to={isSeller ? "/seller" : "/orders"}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> {isSeller ? "Back to seller dashboard" : "Back to orders"}
      </Link>

      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl">{order.order_number}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Placed {dateLabel(order.created_date)} · {isSeller ? "Buyer" : "Seller"}:{" "}
            {isSeller ? order.buyer_name : order.seller_name}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} />
          <StatusBadge status={order.payment_status} />
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-6">
          <section className="overflow-hidden rounded-2xl border border-border/70">
            <table className="w-full text-sm">
              <thead className="bg-secondary/60 text-left text-xs uppercase tracking-[0.12em] text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  {isBuyer && <th className="px-4 py-3" />}
                </tr>
              </thead>
              <tbody>
                {(order.items || []).map((item) => (
                  <tr key={item.listing_id} className="border-t border-border/60 bg-card">
                    <td className="px-4 py-3">
                      <Link
                        to="/products/$productId"
                        params={{ productId: item.listing_id }}
                        className="font-medium hover:text-primary"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {money(item.unit_price)} / {unitLabel(item.unit)}
                        {item.bale_weight_kg ? ` · ${item.bale_weight_kg} kg bale` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {item.qty} {unitLabel(item.unit, item.qty)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{money(item.line_total)}</td>
                    {isBuyer && (
                      <td className="px-4 py-3 text-right">
                        {order.status === "delivered" && !reviewed.includes(item.listing_id) && (
                          <Button size="sm" variant="outline" className="rounded-full" onClick={() => setReviewItem(item)}>
                            Review
                          </Button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="rounded-2xl border border-border/70 bg-card p-6">
            <h2 className="font-heading text-2xl">Delivery & payment</h2>
            <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">Method</p>
                <p className="mt-1">{prettyStatus(order.delivery_option)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">Payment</p>
                <p className="mt-1">{prettyStatus(order.payment_method)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">Contact</p>
                <p className="mt-1">
                  {order.buyer_name} · {order.buyer_phone}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">Address</p>
                <p className="mt-1">
                  {[order.delivery_address, order.delivery_city, order.delivery_district, order.delivery_province]
                    .filter(Boolean)
                    .join(", ") || "Pickup from seller"}
                </p>
              </div>
            </div>
            {order.delivery_notes && (
              <p className="mt-3 rounded-lg bg-secondary/50 px-3 py-2 text-xs text-muted-foreground">
                Note: {order.delivery_notes}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-border/70 bg-card p-6">
            <h2 className="font-heading text-2xl">Status</h2>
            <div className="mt-4">
              <OrderTimeline order={order} />
            </div>
          </section>
        </div>

        <aside className="h-fit space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-border/70 bg-card p-6">
            <h2 className="font-heading text-2xl">Totals</h2>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{money(order.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Delivery</span>
                <span>{order.delivery_charge ? money(order.delivery_charge) : "Free"}</span>
              </div>
              <div className="flex justify-between border-t border-border/70 pt-2 font-heading text-xl">
                <span>Total</span>
                <span>{money(order.total)}</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border/70 bg-card p-6">
            <h2 className="font-heading text-xl">Actions</h2>
            <div className="mt-3 space-y-2">
              {isSeller && nextStatus && (
                <Button className="w-full rounded-full" disabled={busy} onClick={() => act(nextStatus, "")}>
                  {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Mark {prettyStatus(nextStatus).toLowerCase()}
                </Button>
              )}
              {isSeller && ["pending", "confirmed"].includes(order.status) && (
                <Button variant="outline" className="w-full rounded-full" disabled={busy} onClick={decline}>
                  Decline order
                </Button>
              )}
              {isSeller && order.status === "return_requested" && (
                <Button className="w-full rounded-full" disabled={busy} onClick={() => act("returned", "Return accepted")}>
                  Accept return
                </Button>
              )}
              {isBuyer && ["pending", "confirmed"].includes(order.status) && (
                <Button variant="outline" className="w-full rounded-full" disabled={busy} onClick={cancel}>
                  Cancel order
                </Button>
              )}
              {isBuyer && order.status === "delivered" && (
                <Button variant="outline" className="w-full rounded-full" disabled={busy} onClick={requestReturn}>
                  Request a return
                </Button>
              )}
              <Button asChild variant="secondary" className="w-full rounded-full">
                <a
                  href={whatsappLink(
                    isSeller ? order.buyer_phone : order.seller_phone || order.buyer_phone,
                    `Assalam o Alaikum, regarding order ${order.order_number} on hayfeed.pk…`
                  )}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle className="mr-2 h-4 w-4" strokeWidth={1.8} /> Message on WhatsApp
                </a>
              </Button>
            </div>
          </div>
        </aside>
      </div>

      {reviewItem && (
        <ReviewDialog
          open={!!reviewItem}
          onOpenChange={(v) => setReviewItem(v ? reviewItem : null)}
          order={order}
          item={reviewItem}
          onDone={() => queryClient.invalidateQueries({ queryKey: ["order-reviews", orderId] })}
        />
      )}
    </div>
  );
}