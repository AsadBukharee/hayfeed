import { cn } from "@/lib/utils";

export default function StatCard({ label, value, hint, icon: Icon, tone = "default" }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border/70 p-5",
        tone === "primary" ? "bg-primary text-primary-foreground" : "bg-card"
      )}
    >
      <div className="flex items-start justify-between">
        <p
          className={cn(
            "text-[11px] font-semibold uppercase tracking-[0.14em]",
            tone === "primary" ? "text-primary-foreground/70" : "text-muted-foreground"
          )}
        >
          {label}
        </p>
        {Icon && (
          <Icon
            className={cn("h-4 w-4", tone === "primary" ? "text-accent" : "text-accent")}
            strokeWidth={1.7}
          />
        )}
      </div>
      <p className={cn("mt-3 font-heading text-3xl", tone === "primary" && "text-primary-foreground")}>
        {value}
      </p>
      {hint && (
        <p
          className={cn(
            "mt-1 text-xs",
            tone === "primary" ? "text-primary-foreground/70" : "text-muted-foreground"
          )}
        >
          {hint}
        </p>
      )}
    </div>
  );
}