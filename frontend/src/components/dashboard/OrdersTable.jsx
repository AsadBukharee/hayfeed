import { Link } from "@tanstack/react-router";
import { Package } from "lucide-react";
import StatusBadge from "@/components/common/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { dateLabel, money } from "@/lib/format";

export default function OrdersTable({ orders = [], emptyTitle = "No orders yet", emptyBody }) {
  if (!orders.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyBody || "When you place an order it will appear here with its live status."}
        action={
          <Button asChild className="rounded-full px-6">
            <Link to="/marketplace">Browse listings</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border/70">
      <table className="w-full text-sm">
        <thead className="bg-secondary/60 text-left text-xs uppercase tracking-[0.12em] text-muted-foreground">
          <tr>
            <th className="px-4 py-3">Order</th>
            <th className="hidden px-4 py-3 sm:table-cell">Seller</th>
            <th className="hidden px-4 py-3 md:table-cell">Placed</th>
            <th className="px-4 py-3">Total</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className="border-t border-border/60 bg-card">
              <td className="px-4 py-3">
                <p className="font-medium">{o.order_number}</p>
                <p className="text-xs text-muted-foreground">
                  {(o.items || []).length} item{(o.items || []).length === 1 ? "" : "s"}
                </p>
              </td>
              <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">{o.seller_name}</td>
              <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
                {dateLabel(o.created_date)}
              </td>
              <td className="px-4 py-3 font-medium">{money(o.total)}</td>
              <td className="px-4 py-3">
                <StatusBadge status={o.status} />
              </td>
              <td className="px-4 py-3 text-right">
                <Link
                  to="/orders/$orderId"
                  params={{ orderId: o.id }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <Package className="h-3.5 w-3.5" /> View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}