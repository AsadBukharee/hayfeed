import { Link } from "@tanstack/react-router";
import {
  BarChart3,
  Boxes,
  ClipboardList,
  FileText,
  LayoutDashboard,
  ListTree,
  MessageSquare,
  Package,
  Plus,
  ShoppingBasket,
  Store,
  User,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

const NAV = {
  buyer: [
    { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { to: "/orders", label: "My orders", icon: Package },
    { to: "/cart", label: "Basket", icon: ShoppingBasket },
    { to: "/profile", label: "My profile", icon: User },
  ],
  seller: [
    { to: "/seller", label: "Seller overview", icon: Store },
    { to: "/listings/new", label: "New listing", icon: Plus },
    { to: "/orders", label: "Orders", icon: Package },
    { to: "/profile", label: "Farm profile", icon: User },
  ],
  admin: [
    { to: "/admin", label: "Overview", icon: LayoutDashboard },
    { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    { to: "/admin/listings", label: "Listings", icon: Boxes },
    { to: "/admin/orders", label: "Orders", icon: ClipboardList },
    { to: "/admin/customers", label: "Customers", icon: UserRound },
    { to: "/admin/users", label: "Users", icon: Users },
    { to: "/admin/sellers", label: "Sellers", icon: Store },
    { to: "/admin/categories", label: "Categories", icon: ListTree },
    { to: "/admin/subscriptions", label: "Subscriptions", icon: Wallet },
    { to: "/admin/inquiries", label: "Messages", icon: MessageSquare },
  ],
};

export default function DashboardShell({ section = "buyer", title, description, actions, children }) {
  const { user } = useAuth();
  const items = NAV[section] || NAV.buyer;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <aside>
          <div className="rounded-2xl border border-border/70 bg-card p-2">
            {items.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                activeProps={{ className: "bg-primary/10 text-primary font-medium" }}
                activeOptions={{ exact: item.to === "/admin" || item.to === "/dashboard" || item.to === "/seller" }}
              >
                <item.icon className="h-4 w-4" strokeWidth={1.7} />
                {item.label}
              </Link>
            ))}
          </div>

          {section === "buyer" && (
            <Link
              to="/seller"
              className="mt-3 flex items-center gap-2.5 rounded-2xl border border-dashed border-accent/50 bg-card px-4 py-3 text-sm text-foreground/80 hover:border-accent"
            >
              <Store className="h-4 w-4 text-accent" strokeWidth={1.7} />
              Start selling fodder
            </Link>
          )}

          {section === "seller" && (
            <Link
              to="/dashboard"
              className="mt-3 flex items-center gap-2.5 rounded-2xl border border-dashed border-border bg-card px-4 py-3 text-sm text-foreground/80 hover:border-accent"
            >
              <MessageSquare className="h-4 w-4 text-muted-foreground" strokeWidth={1.7} />
              My buying dashboard
            </Link>
          )}

          {user?.role === "admin" && section !== "admin" && (
            <Link
              to="/admin"
              className="mt-3 flex items-center gap-2.5 rounded-2xl border border-dashed border-border bg-card px-4 py-3 text-sm text-foreground/80 hover:border-accent"
            >
              <FileText className="h-4 w-4 text-muted-foreground" strokeWidth={1.7} />
              Admin dashboard
            </Link>
          )}
        </aside>

        <div className={cn("min-w-0")}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-heading text-3xl sm:text-4xl">{title}</h1>
              {description && <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>}
            </div>
            {actions}
          </div>
          <div className="mt-7">{children}</div>
        </div>
      </div>
    </div>
  );
}