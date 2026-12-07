import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";

import AdminOnly from "@/components/admin/AdminOnly";
import DashboardShell from "@/components/dashboard/DashboardShell";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { dateLabel, prettyStatus } from "@/lib/format";
import InquiryReply from "@/components/admin/InquiryReply";
import { db } from "@/api/client";

export const Route = createFileRoute("/_authed/admin/inquiries")({
  head: () => ({ meta: [{ title: "Enquiries & reports — Admin" }] }),
  component: AdminInquiries,
});

const TYPES = ["all", "product", "sample", "export", "report", "contact"];

function AdminInquiries() {
  const queryClient = useQueryClient();
  const [type, setType] = useState("all");
  const [busyId, setBusyId] = useState(null);

  const { data: inquiries, isLoading } = useQuery({
    queryKey: ["admin-inquiries"],
    queryFn: async () => {
      const res = await db.entities.Inquiry.list({ sort: "-created_date", limit: 200 });
      return Array.isArray(res) ? res : res?.items ?? [];
    },
  });

  const update = async (id, status) => {
    setBusyId(id);
    try {
      await db.entities.Inquiry.update(id, { status });
      queryClient.invalidateQueries({ queryKey: ["admin-inquiries"] });
    } finally {
      setBusyId(null);
    }
  };

  const shown = type === "all" ? inquiries || [] : (inquiries || []).filter((q) => q.type === type);

  return (
    <AdminOnly>
      <DashboardShell
        section="admin"
        title="Enquiries & reports"
        description="Buyer questions, sample requests, export enquiries and listing reports."
      >
        <div className="flex flex-wrap gap-2">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`rounded-full border px-4 py-1.5 text-xs font-medium capitalize ${
                type === t
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading enquiries…
          </div>
        ) : !shown.length ? (
          <p className="mt-6 rounded-2xl border border-dashed border-border bg-card/60 p-6 text-sm text-muted-foreground">
            Nothing in this inbox.
          </p>
        ) : (
          <div className="mt-6 space-y-3">
            {shown.map((q) => (
              <div key={q.id} className="rounded-2xl border border-border/70 bg-card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{q.name || "Buyer"}</p>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] capitalize">
                    {prettyStatus(q.type)}
                  </span>
                  <StatusBadge status={q.status} />
                  <span className="ml-auto text-xs text-muted-foreground">{dateLabel(q.created_date)}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {q.seller_name ? `To ${q.seller_name}` : "To hayfeed.pk"}
                  {q.listing_title ? ` · ${q.listing_title}` : ""}
                  {q.phone ? ` · ${q.phone}` : ""}
                  {q.email ? ` · ${q.email}` : ""}
                  {q.destination_country ? ` · ${q.destination_country}` : ""}
                </p>
                <p className="mt-2 text-sm text-foreground/85">{q.message}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {q.email && (
                    <InquiryReply
                      inquiry={q}
                      onReplied={() => queryClient.invalidateQueries({ queryKey: ["admin-inquiries"] })}
                    />
                  )}
                  {q.status !== "responded" && (
                    <Button size="sm" variant="secondary" className="rounded-full" disabled={busyId === q.id} onClick={() => update(q.id, "responded")}>
                      Mark responded
                    </Button>
                  )}
                  {q.status !== "closed" && (
                    <Button size="sm" variant="ghost" className="rounded-full" disabled={busyId === q.id} onClick={() => update(q.id, "closed")}>
                      Close
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </DashboardShell>
    </AdminOnly>
  );
}