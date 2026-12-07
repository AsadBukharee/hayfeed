import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";

import AdminOnly from "@/components/admin/AdminOnly";
import DashboardShell from "@/components/dashboard/DashboardShell";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { dateLabel } from "@/lib/format";
import { db } from "@/api/client";

export const Route = createFileRoute("/_authed/admin/sellers")({
  head: () => ({ meta: [{ title: "Sellers — Admin" }] }),
  component: AdminSellers,
});

function AdminSellers() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState(null);

  const { data: profiles, isLoading } = useQuery({
    queryKey: ["admin-sellers"],
    queryFn: async () => {
      const res = await db.entities.SellerProfile.list({ sort: "-created_date", limit: 200 });
      return Array.isArray(res) ? res : res?.items ?? [];
    },
  });

  const setVerification = async (profile, status, note) => {
    setBusyId(profile.id);
    try {
      const verified = status === "verified";
      await db.entities.SellerProfile.update(profile.id, {
        verification_status: status,
        verification_note: note || "",
      });
      toast.success(verified ? "Seller verified" : `Verification ${status}`);
      queryClient.invalidateQueries({ queryKey: ["admin-sellers"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    } catch (error) {
      toast.error(error?.message || "Could not update verification.");
    } finally {
      setBusyId(null);
    }
  };

  const reject = (profile) => {
    const note = window.prompt("Reason for rejecting verification:");
    if (note === null) return;
    setVerification(profile, "rejected", note);
  };

  return (
    <AdminOnly>
      <DashboardShell
        section="admin"
        title="Sellers & verification"
        description="Phone and business details reviewed here decide who carries the verified badge."
      >
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading sellers…
          </div>
        ) : (
          <div className="space-y-3">
            {(profiles || []).map((p) => (
              <div key={p.id} className="rounded-2xl border border-border/70 bg-card p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to="/sellers/$sellerId"
                        params={{ sellerId: p.id }}
                        className="font-medium hover:text-primary"
                      >
                        {p.business_name}
                      </Link>
                      <StatusBadge status={p.verification_status} />
                      {p.verified && <BadgeCheck className="h-4 w-4 text-primary" strokeWidth={2} />}
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] capitalize">
                        {p.plan}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {p.owner_name || "—"} · {p.phone} · {p.city}, {p.province} · joined{" "}
                      {dateLabel(p.created_date)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {p.rating_avg ? `${p.rating_avg.toFixed(1)}★ from ${p.review_count} reviews` : "No reviews yet"}
                      {p.export_ready ? " · Export ready" : ""}
                    </p>
                    {p.verification_note && (
                      <p className="mt-1 text-xs text-destructive">Note: {p.verification_note}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {p.verification_status !== "verified" && (
                      <Button
                        size="sm"
                        className="rounded-full"
                        disabled={busyId === p.id}
                        onClick={() => setVerification(p, "verified", "")}
                      >
                        Verify
                      </Button>
                    )}
                    {p.verification_status !== "rejected" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        disabled={busyId === p.id}
                        onClick={() => reject(p)}
                      >
                        Reject
                      </Button>
                    )}
                    {p.verification_status === "verified" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full"
                        disabled={busyId === p.id}
                        onClick={() => setVerification(p, "unverified", "Verification removed")}
                      >
                        Remove badge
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