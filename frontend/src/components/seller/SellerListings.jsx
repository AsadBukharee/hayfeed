import { Link } from "@tanstack/react-router";
import { Eye, Loader2, Pause, Pencil, Play, Trash2 } from "lucide-react";
import StatusBadge from "@/components/common/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { dateLabel, money, unitLabel } from "@/lib/format";

export default function SellerListings({ listings = [], onAction, busyId }) {
  if (!listings.length) {
    return (
      <EmptyState
        title="No listings yet"
        description="Create your first listing so buyers can find your fodder."
        action={
          <Button asChild className="rounded-full px-6">
            <Link to="/listings/new">Create a listing</Link>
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
            <th className="px-4 py-3">Listing</th>
            <th className="hidden px-4 py-3 sm:table-cell">Price</th>
            <th className="hidden px-4 py-3 md:table-cell">Stock</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          {listings.map((l) => (
            <tr key={l.id} className="border-t border-border/60 bg-card">
              <td className="px-4 py-3">
                <p className="line-clamp-1 font-medium">{l.title}</p>
                <p className="text-xs text-muted-foreground">
                  {l.category_name} · {dateLabel(l.created_date)}
                </p>
              </td>
              <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">
                {money(l.unit_price)} / {unitLabel(l.unit)}
              </td>
              <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
                {Number(l.quantity_available || 0).toLocaleString("en-PK")}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={l.status} />
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center justify-end gap-1">
                  <Button asChild size="icon" variant="ghost" aria-label="View">
                    <Link to="/products/$productId" params={{ productId: l.id }}>
                      <Eye className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild size="icon" variant="ghost" aria-label="Edit">
                    <Link to="/listings/$listingId/edit" params={{ listingId: l.id }}>
                      <Pencil className="h-4 w-4" />
                    </Link>
                  </Button>
                  {l.status === "active" ? (
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Pause"
                      disabled={busyId === l.id}
                      onClick={() => onAction(l.id, "pause")}
                    >
                      {busyId === l.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pause className="h-4 w-4" />}
                    </Button>
                  ) : (
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Activate"
                      disabled={busyId === l.id}
                      onClick={() => onAction(l.id, "activate")}
                    >
                      {busyId === l.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                    </Button>
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Delete"
                    disabled={busyId === l.id}
                    onClick={() => onAction(l.id, "delete")}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}