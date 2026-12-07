import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import AdminOnly from "@/components/admin/AdminOnly";
import DashboardShell from "@/components/dashboard/DashboardShell";
import StatusBadge from "@/components/common/StatusBadge";
import { dateLabel, money } from "@/lib/format";
import { db } from "@/api/client";

export const Route = createFileRoute("/_authed/admin/orders")({
  head: () => ({ meta: [{ title: "Orders — Admin" }] }),
  component: AdminOrders,
});

const STATUSES = ["pending", "confirmed", "preparing", "shipped", "delivered", "cancelled", "return_requested", "returned"];
const PAYMENTS = ["unpaid", "pending", "paid", "refunded"];

function AdminOrders() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState(null);

  const { data: orders, isLoading } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const res = await db.entities.Order.list({ sort: "-created_date", limit: 200 });
      return Array.isArray(res) ? res : res?.items ?? [];
    },
  });

  const update = async (id, patch) => {
    setBusyId(id);
    try {
      await db.entities.Order.update(id, patch);
      toast.success("Order updated");
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    } catch (error) {
      toast.error(error?.message || "Could not update the order.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminOnly>
      <DashboardShell
        section="admin"
        title="Orders & complaints"
        description="Every order across the marketplace, with payment and delivery status."
      >
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading orders…
          </div>
        ) : !orders?.length ? (
          <p className="rounded-2xl border border-dashed border-border bg-card/60 p-6 text-sm text-muted-foreground">
            No orders have been placed yet.
          </p>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => (
              <div key={o.id} className="rounded-2xl border border-border/70 bg-card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to="/orders/$orderId" params={{ orderId: o.id }} className="font-medium hover:text-primary">
                    {o.order_number}
                  </Link>
                  <StatusBadge status={o.status} />
                  <StatusBadge status={o.payment_status} />
                  <span className="ml-auto font-heading text-lg">{money(o.total)}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {o.buyer_name} → {o.seller_name} · {dateLabel(o.created_date)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {(o.items || []).map((i) => `${i.qty} × ${i.title}`).join(", ")}
                </p>
                {(o.cancel_reason || o.return_reason) && (
                  <p className="mt-1 text-xs text-destructive">
                    {o.cancel_reason || o.return_reason}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <select
                    value={o.status}
                    disabled={busyId === o.id}
                    onChange={(e) => update(o.id, { status: e.target.value })}
                    className="h-9 rounded-full border border-input bg-background px-3 text-xs"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                  <select
                    value={o.payment_status}
                    disabled={busyId === o.id}
                    onChange={(e) => update(o.id, { payment_status: e.target.value })}
                    className="h-9 rounded-full border border-input bg-background px-3 text-xs"
                  >
                    {PAYMENTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </DashboardShell>
    </AdminOnly>
  );
}