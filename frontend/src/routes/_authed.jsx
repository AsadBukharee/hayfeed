import { createFileRoute, Outlet } from "@tanstack/react-router";
import SiteHeader from "@/components/site/SiteHeader";
import { requireSignedIn } from "@/lib/AuthContext";

// Everything under src/routes/_authed/ needs a session; signed-out visitors go to /login and come back.
export const Route = createFileRoute("/_authed")({
  beforeLoad: requireSignedIn,
  component: AuthedLayout,
});

function AuthedLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
