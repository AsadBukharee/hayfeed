import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@/lib/server-fn";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import OrdersTable from "@/components/dashboard/OrdersTable";
import { getBuyerOrders } from "@/lib/order.functions";

export const Route = createFileRoute("/_authed/orders/")({
  head: () => ({ meta: [{ title: "My orders — hayfeed.pk" }] }),
  component: OrdersPage,
});

const FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
];

function OrdersPage() {
  const fetchOrders = useServerFn(getBuyerOrders);
  const [filter, setFilter] = useState("all");
  const { data, isLoading } = useQuery({
    queryKey: ["buyer-orders"],
    queryFn: () => fetchOrders(),
  });

  const orders = data?.orders || [];
  const shown = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  return (
    <DashboardShell
      section="buyer"
      title="My orders"
      description="Track every order from confirmation through to delivery."
    >
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
              filter === f.key
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading orders…
          </div>
        ) : (
          <OrdersTable orders={shown} emptyTitle={filter === "all" ? "No orders yet" : "Nothing in this status"} />
        )}
      </div>
    </DashboardShell>
  );
}