import { cn } from "@/lib/utils";
import { dateTimeLabel, prettyStatus } from "@/lib/format";

const FLOW = ["pending", "confirmed", "preparing", "shipped", "delivered"];

export default function OrderTimeline({ order }) {
  const currentIndex = FLOW.indexOf(order.status);
  const closed = ["cancelled", "return_requested", "returned"].includes(order.status);

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {FLOW.map((step, i) => {
          const done = !closed && currentIndex >= i;
          return (
            <span
              key={step}
              className={cn(
                "rounded-full border px-3 py-1 text-[11px] font-medium",
                done
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground"
              )}
            >
              {prettyStatus(step)}
            </span>
          );
        })}
        {closed && (
          <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-[11px] font-medium text-amber-900">
            {prettyStatus(order.status)}
          </span>
        )}
      </div>

      <ol className="mt-5 space-y-3 border-l border-border pl-4">
        {(order.status_history || []).map((h, i) => (
          <li key={`${h.status}-${i}`} className="relative">
            <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent" />
            <p className="text-sm font-medium">{prettyStatus(h.status)}</p>
            <p className="text-xs text-muted-foreground">{dateTimeLabel(h.at)}</p>
            {h.note && <p className="mt-0.5 text-xs text-muted-foreground">{h.note}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}