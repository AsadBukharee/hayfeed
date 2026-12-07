import { Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { dateLabel, money, prettyStatus } from "@/lib/format";

const NEXT = { pending: "confirmed", confirmed: "preparing", preparing: "shipped", shipped: "delivered" };

export default function SellerOrders({ orders = [], onAdvance, busyId }) {
  if (!orders.length) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-card/60 p-6 text-sm text-muted-foreground">
        No orders yet. Orders placed online will appear here for you to confirm and dispatch.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {orders.map((o) => (
        <div key={o.id} className="rounded-2xl border border-border/70 bg-card p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/orders/$orderId"
              params={{ orderId: o.id }}
              className="font-medium hover:text-primary"
            >
              {o.order_number}
            </Link>
            <StatusBadge status={o.status} />
            <span className="ml-auto font-heading text-lg">{money(o.total)}</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {o.buyer_name} · {o.buyer_phone} · {dateLabel(o.created_date)} ·{" "}
            {prettyStatus(o.delivery_option)}
          </p>
          <p className="mt-1.5 line-clamp-1 text-sm text-foreground/80">
            {(o.items || []).map((i) => `${i.qty} × ${i.title}`).join(", ")}
          </p>
          {NEXT[o.status] && (
            <Button
              size="sm"
              className="mt-3 rounded-full"
              disabled={busyId === o.id}
              onClick={() => onAdvance(o.id, NEXT[o.status])}
            >
              {busyId === o.id ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
              Mark {prettyStatus(NEXT[o.status]).toLowerCase()}
            </Button>
          )}
          {o.status === "return_requested" && (
            <Button
              size="sm"
              variant="outline"
              className="mt-3 rounded-full"
              disabled={busyId === o.id}
              onClick={() => onAdvance(o.id, "returned")}
            >
              Accept return
            </Button>
          )}
        </div>
      ))}
    </div>
  );
}