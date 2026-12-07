import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Mail, MessageSquare, Phone, ShoppingBag } from "lucide-react";

import AdminOnly from "@/components/admin/AdminOnly";
import DashboardShell from "@/components/dashboard/DashboardShell";
import StatusBadge from "@/components/common/StatusBadge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { dateLabel, money } from "@/lib/format";
import { db } from "@/api/client";

export const Route = createFileRoute("/_authed/admin/customers")({
  head: () => ({ meta: [{ title: "Customers — Admin" }] }),
  component: AdminCustomers,
});

const items = (res) => (Array.isArray(res) ? res : res?.items ?? []);

function AdminCustomers() {
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-customers"],
    queryFn: async () => {
      const [orders, inquiries] = await Promise.all([
        db.entities.Order.list({ sort: "-created_date", limit: 300 }),
        db.entities.Inquiry.list({ sort: "-created_date", limit: 300 }),
      ]);
      return { orders: items(orders), inquiries: items(inquiries) };
    },
  });

  const { customers, inquiryMap } = useMemo(() => {
    const orders = data?.orders || [];
    const inquiries = data?.inquiries || [];
    const map = new Map();
    for (const o of orders) {
      const key = o.buyer_id || o.buyer_email || "unknown";
      if (!map.has(key)) {
        map.set(key, {
          key,
          id: o.buyer_id,
          name: o.buyer_name || "Buyer",
          email: o.buyer_email || "",
          phone: o.buyer_phone || "",
          orders: [],
          spend: 0,
          lastOrder: null,
        });
      }
      const c = map.get(key);
      c.orders.push(o);
      if (o.status !== "cancelled") c.spend += o.total || 0;
      if (!c.lastOrder || new Date(o.created_date) > new Date(c.lastOrder)) {
        c.lastOrder = o.created_date;
      }
    }
    const iMap = new Map();
    for (const i of inquiries) {
      const k = i.buyer_id || i.email;
      if (!iMap.has(k)) iMap.set(k, []);
      iMap.get(k).push(i);
    }
    const list = [...map.values()].sort((a, b) => b.spend - a.spend);
    return { customers: list, inquiryMap: iMap };
  }, [data]);

  const filtered = q.trim()
    ? customers.filter(
        (c) =>
          c.name.toLowerCase().includes(q.toLowerCase()) ||
          c.email.toLowerCase().includes(q.toLowerCase()) ||
          c.phone.includes(q)
      )
    : customers;

  const selected = customers.find((c) => c.key === openId);
  const selectedInquiries = selected ? inquiryMap.get(selected.id || selected.email) || [] : [];

  return (
    <AdminOnly>
      <DashboardShell
        section="admin"
        title="Customer management"
        description="Every buyer who has placed an order, with spend, order history and messages."
      >
        <div className="mb-4 text-sm text-muted-foreground">
          {customers.length} customer{customers.length === 1 ? "" : "s"} ·{" "}
          {money(customers.reduce((s, c) => s + c.spend, 0))} lifetime order value
        </div>

        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search customers by name, email or phone"
          className="h-9 w-full max-w-sm rounded-md border border-input bg-background px-3 text-sm"
        />

        {isLoading ? (
          <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading customers…
          </div>
        ) : !filtered.length ? (
          <p className="mt-6 rounded-2xl border border-dashed border-border bg-card/60 p-6 text-sm text-muted-foreground">
            No customers yet.
          </p>
        ) : (
          <div className="mt-5 space-y-2.5">
            {filtered.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setOpenId(c.key)}
                className="flex w-full flex-wrap items-center gap-3 rounded-2xl border border-border/70 bg-card p-4 text-left transition-colors hover:border-accent/50"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-primary">
                  <ShoppingBag className="h-4 w-4" strokeWidth={1.7} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{c.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{c.email || "No email"}</p>
                  {c.phone && <p className="text-[11px] text-muted-foreground">{c.phone}</p>}
                </div>
                <div className="text-right">
                  <p className="font-heading text-lg">{money(c.spend)}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {c.orders.length} order{c.orders.length === 1 ? "" : "s"} · last {dateLabel(c.lastOrder)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}

        <Dialog open={!!selected} onOpenChange={(o) => !o && setOpenId(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{selected?.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-1 text-sm text-muted-foreground">
              {selected?.email && (
                <p className="flex items-center gap-2">
                  <Mail className="h-4 w-4" /> {selected.email}
                </p>
              )}
              {selected?.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4" /> {selected.phone}
                </p>
              )}
              <p>
                Lifetime spend: <span className="font-medium text-foreground">{money(selected?.spend || 0)}</span>
              </p>
            </div>

            <div className="mt-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Orders
              </h3>
              <div className="mt-2 space-y-2">
                {(selected?.orders || []).map((o) => (
                  <div key={o.id} className="flex items-center gap-2 rounded-xl border border-border/60 p-3">
                    <StatusBadge status={o.status} />
                    <span className="text-xs text-muted-foreground">{o.order_number}</span>
                    <span className="ml-auto font-medium">{money(o.total)}</span>
                    <span className="text-[11px] text-muted-foreground">{dateLabel(o.created_date)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                <MessageSquare className="h-3.5 w-3.5" /> Messages
              </h3>
              <div className="mt-2 space-y-2">
                {!selectedInquiries.length ? (
                  <p className="text-xs text-muted-foreground">No messages from this customer.</p>
                ) : (
                  selectedInquiries.map((i) => (
                    <div key={i.id} className="rounded-xl border border-border/60 p-3">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={i.status} />
                        <span className="text-[11px] capitalize text-muted-foreground">
                          {i.type}
                        </span>
                        <span className="ml-auto text-[11px] text-muted-foreground">
                          {dateLabel(i.created_date)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm">{i.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <DialogClose asChild>
                <Button variant="outline" size="sm">
                  Close
                </Button>
              </DialogClose>
            </div>
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </AdminOnly>
  );
}