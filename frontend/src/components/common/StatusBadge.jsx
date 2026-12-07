import { cn } from "@/lib/utils";
import { prettyStatus, statusTone } from "@/lib/format";

export default function StatusBadge({ status, className }) {
  if (!status) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
        statusTone[status] || "bg-muted text-muted-foreground border-border",
        className
      )}
    >
      {prettyStatus(status)}
    </span>
  );
}