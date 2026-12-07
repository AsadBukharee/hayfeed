// Where to send the visitor after signing in. Keep the check in one place — it is
// security-sensitive: a value like "/.//evil.com" or "/\evil.com" parses same-origin but
// normalises to a protocol-relative URL, so the path must start with exactly one "/".
const AUTH_PAGES = new Set(["/login", "/register", "/forgot-password", "/reset-password"]);

export function sanitizeReturnTo(raw) {
  if (!raw || typeof window === "undefined") return "/";
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin) return "/";
    url.searchParams.delete("returnTo");
    // An auth page is never a destination: /reset-password?token=… would carry a live credential.
    if (AUTH_PAGES.has(url.pathname.replace(/\/+$/, "") || "/")) return "/";
    const path = url.pathname + url.search;
    if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return "/";
    return path;
  } catch {
    return "/";
  }
}

export function safeReturnTo(search) {
  if (typeof window === "undefined") return "/";
  return sanitizeReturnTo(new URLSearchParams(search ?? window.location.search).get("returnTo"));
}

export function currentPath() {
  if (typeof window === "undefined") return "/";
  return sanitizeReturnTo(window.location.pathname + window.location.search);
}

// `search` for a <Link> to an auth page that should come back to `returnTo`.
export function returnToSearch(returnTo) {
  return returnTo && returnTo !== "/" ? { returnTo } : {};
}
