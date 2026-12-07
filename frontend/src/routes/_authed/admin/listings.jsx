import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";

import AdminOnly from "@/components/admin/AdminOnly";
import DashboardShell from "@/components/dashboard/DashboardShell";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { dateLabel, money, unitLabel } from "@/lib/format";
import { db } from "@/api/client";

export const Route = createFileRoute("/_authed/admin/listings")({
  head: () => ({ meta: [{ title: "Listings — Admin" }] }),
  component: AdminListings,
});

const TABS = ["pending", "active", "paused", "rejected", "sold_out", "all"];

function AdminListings() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("pending");
  const [busyId, setBusyId] = useState(null);

  const { data: listings, isLoading } = useQuery({
    queryKey: ["admin-listings"],
    queryFn: async () => {
      const res = await db.entities.Listing.list({ sort: "-created_date", limit: 200 });
      return Array.isArray(res) ? res : res?.items ?? [];
    },
  });

  const update = async (id, patch) => {
    setBusyId(id);
    try {
      await db.entities.Listing.update(id, patch);
      toast.success("Listing updated");
      queryClient.invalidateQueries({ queryKey: ["admin-listings"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    } catch (error) {
      toast.error(error?.message || "Could not update the listing.");
    } finally {
      setBusyId(null);
    }
  };

  const reject = (listing) => {
    const note = window.prompt("Why is this listing being rejected? (shown to the seller)");
    if (note === null) return;
    update(listing.id, { status: "rejected", rejection_note: note });
  };

  const shown = tab === "all" ? listings || [] : (listings || []).filter((l) => l.status === tab);

  return (
    <AdminOnly>
      <DashboardShell
        section="admin"
        title="Listings"
        description="Approve, reject or feature what goes on the floor."
      >
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-full border px-4 py-1.5 text-xs font-medium capitalize ${
                tab === t
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.replace("_", " ")}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading listings…
          </div>
        ) : !shown.length ? (
          <p className="mt-6 rounded-2xl border border-dashed border-border bg-card/60 p-6 text-sm text-muted-foreground">
            Nothing in this queue.
          </p>
        ) : (
          <div className="mt-6 space-y-3">
            {shown.map((l) => (
              <div key={l.id} className="rounded-2xl border border-border/70 bg-card p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to="/products/$productId"
                        params={{ productId: l.id }}
                        className="font-medium hover:text-primary"
                      >
                        {l.title}
                      </Link>
                      <StatusBadge status={l.status} />
                      {l.featured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-accent/20 px-2 py-0.5 text-[11px] font-medium">
                          <Star className="h-3 w-3" /> Featured
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {l.seller_name} · {l.city}, {l.province} · {dateLabel(l.created_date)}
                    </p>
                    <p className="mt-1 text-sm text-foreground/80">
                      {money(l.unit_price)} / {unitLabel(l.unit)} · {l.quantity_available}{" "}
                      {unitLabel(l.unit, l.quantity_available)} available
                    </p>
                    {l.rejection_note && (
                      <p className="mt-1 text-xs text-destructive">Note: {l.rejection_note}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {l.status !== "active" && (
                      <Button size="sm" className="rounded-full" disabled={busyId === l.id} onClick={() => update(l.id, { status: "active" })}>
                        Approve
                      </Button>
                    )}
                    {l.status === "active" && (
                      <Button size="sm" variant="outline" className="rounded-full" disabled={busyId === l.id} onClick={() => update(l.id, { status: "paused" })}>
                        Pause
                      </Button>
                    )}
                    <Button size="sm" variant="outline" className="rounded-full" disabled={busyId === l.id} onClick={() => update(l.id, { featured: !l.featured })}>
                      {l.featured ? "Unfeature" : "Feature"}
                    </Button>
                    {l.status !== "rejected" && (
                      <Button size="sm" variant="ghost" className="rounded-full text-destructive" disabled={busyId === l.id} onClick={() => reject(l)}>
                        Reject
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </DashboardShell>
    </AdminOnly>
  );
}