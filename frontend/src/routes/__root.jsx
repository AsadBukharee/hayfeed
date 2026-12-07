import { HeadContent, Outlet, createRootRouteWithContext } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/AuthContext";
import { CartProvider } from "@/lib/cart";
import { LanguageProvider } from "@/lib/i18n";

export const Route = createRootRouteWithContext()({
  // Per-page <title>/meta come from each route's head(); this is the shared base.
  head: () => ({
    meta: [
      { title: "hayfeed.pk — Agricultural Hay & Fodder Marketplace" },
      {
        name: "description",
        content:
          "Pakistan's dedicated marketplace for hay, silage and crop residues. Buy from verified growers or list your own harvest.",
      },
    ],
  }),
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  component: RootComponent,
});

function RootComponent() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <CartProvider>
          <HeadContent />
          <Outlet />
          <Toaster />
        </CartProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
