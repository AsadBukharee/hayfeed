import { MessageSquare, Phone } from "lucide-react";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { dateLabel, prettyStatus } from "@/lib/format";

export default function SellerInquiries({ inquiries = [], onMark, busyId }) {
  if (!inquiries.length) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-card/60 p-6 text-sm text-muted-foreground">
        No enquiries yet. Buyers who message you from a listing will appear here.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {inquiries.map((q) => (
        <div key={q.id} className="rounded-2xl border border-border/70 bg-card p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-medium">
              <MessageSquare className="h-3.5 w-3.5 text-accent" strokeWidth={1.8} />
              {q.name || "Buyer"}
            </span>
            <StatusBadge status={q.status} />
            <span className="ml-auto text-xs text-muted-foreground">{dateLabel(q.created_date)}</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {prettyStatus(q.type)}
            {q.listing_title ? ` · ${q.listing_title}` : ""}
            {q.quantity ? ` · ${q.quantity}` : ""}
            {q.destination_country ? ` · ${q.destination_country}` : ""}
          </p>
          <p className="mt-2 text-sm text-foreground/85">{q.message}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {q.phone && (
              <Button asChild size="sm" variant="outline" className="rounded-full">
                <a href={`tel:${q.phone.replace(/\s/g, "")}`}>
                  <Phone className="mr-1.5 h-3.5 w-3.5" /> {q.phone}
                </a>
              </Button>
            )}
            {q.status === "new" && (
              <Button
                size="sm"
                variant="secondary"
                className="rounded-full"
                disabled={busyId === q.id}
                onClick={() => onMark(q.id, "responded")}
              >
                Mark responded
              </Button>
            )}
            {q.status !== "closed" && (
              <Button
                size="sm"
                variant="ghost"
                className="rounded-full"
                disabled={busyId === q.id}
                onClick={() => onMark(q.id, "closed")}
              >
                Close
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}