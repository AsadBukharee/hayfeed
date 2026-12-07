import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { LayoutDashboard, LogOut, Menu, ShoppingBasket, Wheat, X } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useCart } from "@/lib/cart";
import { useT } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import LanguageSwitcher from "@/components/site/LanguageSwitcher";

export default function SiteHeader() {
  const t = useT();
  const { user, isAuthenticated, isLoadingAuth, logout, navigateToLogin } = useAuth();
  const { count } = useCart();
  const [open, setOpen] = useState(false);

  const links = [
    { to: "/marketplace", label: t("nav.marketplace") },
    { to: "/categories", label: t("nav.categories") },
    { to: "/export", label: t("nav.export") },
    { to: "/pricing", label: t("nav.sellers") },
    { to: "/about", label: t("nav.about") },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-accent/25 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Wheat className="h-4.5 w-4.5" strokeWidth={1.6} />
          </span>
          <span className="font-heading text-2xl leading-none tracking-tight">
            hayfeed<span className="text-accent">.</span>pk
          </span>
        </Link>

        <nav className="hidden items-center gap-7 lg:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "text-foreground font-medium" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            to="/cart"
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary"
            aria-label={t("header.cart")}
          >
            <ShoppingBasket className="h-5 w-5" strokeWidth={1.6} />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold text-primary-foreground">
                {count}
              </span>
            )}
          </Link>

          {!isLoadingAuth && isAuthenticated ? (
            <div className="hidden items-center gap-1 sm:flex">
              <Button asChild variant="ghost" size="sm" className="gap-2">
                <Link to="/dashboard">
                  <LayoutDashboard className="h-4 w-4" strokeWidth={1.6} />
                  {t("header.dashboard")}
                </Link>
              </Button>
              <Button variant="ghost" size="icon" onClick={logout} aria-label={t("header.signout")}>
                <LogOut className="h-4 w-4" strokeWidth={1.6} />
              </Button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button variant="ghost" size="sm" onClick={navigateToLogin}>
                {t("header.signin")}
              </Button>
              <Button asChild size="sm" className="rounded-full px-5">
                <Link to="/register">{t("header.join")}</Link>
              </Button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-secondary lg:hidden"
            aria-label={t("header.menu")}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <LanguageSwitcher />
        </div>
      </div>

      <div className={cn("overflow-hidden border-t border-border/60 lg:hidden", open ? "block" : "hidden")}>
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3 sm:px-6">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm text-foreground/80 hover:bg-secondary"
            >
              {l.label}
            </Link>
          ))}
          <div className="mt-2 flex gap-2 border-t border-border/60 pt-3">
            {!isLoadingAuth && isAuthenticated ? (
              <>
                <Button asChild variant="outline" size="sm" className="flex-1">
                  <Link to="/dashboard" onClick={() => setOpen(false)}>
                    {t("header.dashboard")}
                  </Link>
                </Button>
                <Button variant="ghost" size="sm" onClick={logout}>
                  {t("header.signout")}
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" size="sm" className="flex-1" onClick={navigateToLogin}>
                  {t("header.signin")}
                </Button>
                <Button asChild size="sm" className="flex-1">
                  <Link to="/register" onClick={() => setOpen(false)}>
                    {t("header.joinShort")}
                  </Link>
                </Button>
              </>
            )}
          </div>
          {user?.full_name && (
            <p className="px-3 pt-2 text-xs text-muted-foreground">
              {t("header.signedInAs", { name: user.full_name })}
            </p>
          )}
        </div>
      </div>
    </header>
  );
}