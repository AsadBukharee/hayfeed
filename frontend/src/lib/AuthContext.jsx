import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { redirect, useRouter } from "@tanstack/react-router";
import { createContext, useContext, useMemo } from "react";

import { api, session } from "@/api/client";
import { currentPath } from "@/lib/authReturnTo";

/**
 * The visitor, resolved once per page load and cached in the router's QueryClient.
 * Resolves to `{ user }`; an anonymous visitor (no token, or a rejected one) is `{ user: null }`.
 * An outage rejects instead, so it is never cached as "signed out".
 */
export const authQuery = queryOptions({
  queryKey: ["auth", "me"],
  queryFn: async () => {
    if (!session.hasToken()) return { user: null };
    try {
      return { user: await api.get("/auth/me/") };
    } catch (error) {
      if (error?.status === 401 || error?.status === 403) {
        session.clear();
        return { user: null };
      }
      throw error;
    }
  },
  staleTime: Infinity,
  retry: false,
});

// beforeLoad for the signed-in area: no child loader ever runs for an anonymous visitor.
export async function requireSignedIn({ context, location }) {
  const { user } = await context.queryClient.ensureQueryData(authQuery);
  if (user) return { user };
  throw redirect({ to: "/login", search: { returnTo: location.href } });
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { data, error, isPending } = useQuery(authQuery);

  const value = useMemo(() => {
    const startSession = (payload) => {
      session.save(payload);
      queryClient.setQueryData(authQuery.queryKey, { user: payload.user });
      return payload.user;
    };
    return {
      user: data?.user ?? null,
      isAuthenticated: !!data?.user,
      isLoadingAuth: isPending,
      authError: error ? { type: "unknown", message: error.message ?? "Failed to load session" } : null,
      refresh: () => queryClient.fetchQuery({ ...authQuery, staleTime: 0 }),
      login: async (credentials) => startSession(await api.post("/auth/login/", credentials)),
      register: async (details) => startSession(await api.post("/auth/register/", details)),
      resetPassword: async (body) => startSession(await api.post("/auth/password/reset/", body)),
      logout: () => {
        session.clear();
        // Drop every cached answer that belonged to the signed-in visitor.
        queryClient.clear();
        queryClient.setQueryData(authQuery.queryKey, { user: null });
        router.navigate({ to: "/" });
      },
      navigateToLogin: () => router.navigate({ to: "/login", search: { returnTo: currentPath() } }),
    };
  }, [data, error, isPending, queryClient, router]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
