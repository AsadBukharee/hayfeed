import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";

import AdminOnly from "@/components/admin/AdminOnly";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { money } from "@/lib/format";
import { db } from "@/api/client";

export const Route = createFileRoute("/_authed/admin/analytics")({
  head: () => ({ meta: [{ title: "Analytics — Admin" }] }),
  component: AdminAnalytics,
});

const items = (res) => (Array.isArray(res) ? res : res?.items ?? []);
const COLORS = ["#3F6B4A", "#C9A05C", "#8A6D3B", "#5B8C5A", "#A67C52", "#7B6240", "#9CAF88", "#B08D57"];

const monthKey = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
const monthLabel = (k) => {
  const [y, m] = k.split("-");
  return new Date(Number(y), Number(m) - 1).toLocaleDateString("en-GB", { month: "short" });
};

function ChartCard({ title, children }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card p-5">
      <h2 className="font-heading text-xl">{title}</h2>
      <div className="mt-4 h-64">{children}</div>
    </div>
  );
}

function Empty({ label }) {
  return (
    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
      {label}
    </div>
  );
}

function AdminAnalytics() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-analytics"],
    queryFn: async () => {
      const [orders, listings, inquiries, subscriptions] = await Promise.all([
        db.entities.Order.list({ sort: "-created_date", limit: 300 }),
        db.entities.Listing.list({ sort: "-created_date", limit: 300 }),
        db.entities.Inquiry.list({ sort: "-created_date", limit: 300 }),
        db.entities.Subscription.list({ sort: "-created_date", limit: 300 }),
      ]);
      return {
        orders: items(orders),
        listings: items(listings),
        inquiries: items(inquiries),
        subscriptions: items(subscriptions),
      };
    },
  });

  const charts = useMemo(() => {
    const orders = data?.orders || [];
    const listings = data?.listings || [];
    const inquiries = data?.inquiries || [];
    const subscriptions = data?.subscriptions || [];

    // revenue by month (last 8 months)
    const byMonth = new Map();
    for (const o of orders) {
      const k = monthKey(o.created_date);
      if (!k) continue;
      if (!byMonth.has(k)) byMonth.set(k, { month: k, revenue: 0, orders: 0 });
      const row = byMonth.get(k);
      if (o.status !== "cancelled") row.revenue += o.total || 0;
      row.orders += 1;
    }
    const months = [...byMonth.values()]
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-8)
      .map((r) => ({ ...r, label: monthLabel(r.month), revenueK: Math.round(r.revenue / 1000) }));

    // orders by status
    const statusMap = new Map();
    for (const o of orders) statusMap.set(o.status, (statusMap.get(o.status) || 0) + 1);
    const byStatus = [...statusMap.entries()].map(([name, value]) => ({ name: name.replace(/_/g, " "), value }));

    // listings by status
    const listingStatusMap = new Map();
    for (const l of listings) listingStatusMap.set(l.status, (listingStatusMap.get(l.status) || 0) + 1);
    const listingsByStatus = [...listingStatusMap.entries()].map(([name, value]) => ({
      name: name.replace(/_/g, " "),
      value,
    }));

    // listings by category
    const catMap = new Map();
    for (const l of listings) {
      const c = l.category_name || "Uncategorised";
      catMap.set(c, (catMap.get(c) || 0) + 1);
    }
    const byCategory = [...catMap.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);

    // inquiry types
    const inqMap = new Map();
    for (const i of inquiries) inqMap.set(i.type, (inqMap.get(i.type) || 0) + 1);
    const byInquiryType = [...inqMap.entries()].map(([name, value]) => ({ name, value }));

    // top sellers by revenue
    const sellerMap = new Map();
    for (const o of orders) {
      if (o.status === "cancelled") continue;
      const s = o.seller_name || "Unknown";
      sellerMap.set(s, (sellerMap.get(s) || 0) + (o.total || 0));
    }
    const topSellers = [...sellerMap.entries()]
      .map(([name, value]) => ({ name, value: Math.round(value / 1000) }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);

    const orderRevenue = orders
      .filter((o) => o.status !== "cancelled")
      .reduce((s, o) => s + (o.total || 0), 0);
    const subRevenue = subscriptions
      .filter((s) => s.payment_status === "paid")
      .reduce((s, x) => s + (x.price || 0), 0);

    return {
      months,
      byStatus,
      listingsByStatus,
      byCategory,
      byInquiryType,
      topSellers,
      orderRevenue,
      subRevenue,
      counts: { orders: orders.length, listings: listings.length, inquiries: inquiries.length },
    };
  }, [data]);

  return (
    <AdminOnly>
      <DashboardShell
        section="admin"
        title="Analytics dashboard"
        description="Revenue, orders, listings and demand across the marketplace."
      >
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading analytics…
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KPI label="Order revenue" value={money(charts.orderRevenue)} />
              <KPI label="Subscription revenue" value={money(charts.subRevenue)} />
              <KPI label="Orders" value={charts.counts.orders} />
              <KPI label="Live enquiries" value={charts.counts.inquiries} />
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <ChartCard title="Revenue by month (Rs ’000)">
                {charts.months.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={charts.months}>
                      <defs>
                        <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3F6B4A" stopOpacity={0.4} />
                          <stop offset="100%" stopColor="#3F6B4A" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                      <Tooltip
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12 }}
                        formatter={(v) => [`Rs ${v}k`, "Revenue"]}
                      />
                      <Area type="monotone" dataKey="revenueK" stroke="#3F6B4A" strokeWidth={2} fill="url(#rev)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <Empty label="No orders yet." />
                )}
              </ChartCard>

              <ChartCard title="Orders by status">
                {charts.byStatus.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.byStatus} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                      <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                      <Tooltip
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12 }}
                      />
                      <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                        {charts.byStatus.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <Empty label="No orders yet." />
                )}
              </ChartCard>

              <ChartCard title="Listings by category">
                {charts.byCategory.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.byCategory}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" interval={0} angle={-15} textAnchor="end" height={50} />
                      <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                      <Tooltip
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12 }}
                      />
                      <Bar dataKey="value" radius={[6, 6, 0, 0]} fill="#C9A05C" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <Empty label="No listings yet." />
                )}
              </ChartCard>

              <ChartCard title="Listings by status">
                {charts.listingsByStatus.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={charts.listingsByStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} innerRadius={45} paddingAngle={2}>
                        {charts.listingsByStatus.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12 }}
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <Empty label="No listings yet." />
                )}
              </ChartCard>

              <ChartCard title="Top sellers by revenue (Rs ’000)">
                {charts.topSellers.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.topSellers} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                      <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                      <Tooltip
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12 }}
                        formatter={(v) => [`Rs ${v}k`, "Revenue"]}
                      />
                      <Bar dataKey="value" radius={[0, 6, 6, 0]} fill="#3F6B4A" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <Empty label="No seller revenue yet." />
                )}
              </ChartCard>

              <ChartCard title="Enquiries by type">
                {charts.byInquiryType.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={charts.byInquiryType} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} paddingAngle={2}>
                        {charts.byInquiryType.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12 }}
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <Empty label="No enquiries yet." />
                )}
              </ChartCard>
            </div>
          </>
        )}
      </DashboardShell>
    </AdminOnly>
  );
}

function KPI({ label, value }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card p-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className="mt-2 font-heading text-2xl">{value}</p>
    </div>
  );
}