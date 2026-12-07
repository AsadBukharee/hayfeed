// The single door to the Django API. Tokens live in localStorage; an expired access
// token is refreshed once, transparently, and concurrent requests share that refresh.

const BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

// Uploaded photos are stored as /media/... paths. When the API lives on another domain
// they have to be fetched from there, not from the website's own address.
const API_ORIGIN = /^https?:\/\//.test(BASE) ? new URL(BASE).origin : "";
export const assetUrl = (src) =>
  API_ORIGIN && typeof src === "string" && src.startsWith("/media/") ? API_ORIGIN + src : src;
const ACCESS_KEY = "hayfeed_access";
const REFRESH_KEY = "hayfeed_refresh";

const storage = {
  get(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      if (value) window.localStorage.setItem(key, value);
      else window.localStorage.removeItem(key);
    } catch {
      /* storage may be unavailable (private mode) — the session then lasts for this page only */
    }
  },
};

export const session = {
  hasToken: () => !!storage.get(ACCESS_KEY),
  save({ access, refresh }) {
    if (access) storage.set(ACCESS_KEY, access);
    if (refresh) storage.set(REFRESH_KEY, refresh);
  },
  clear() {
    storage.set(ACCESS_KEY, null);
    storage.set(REFRESH_KEY, null);
  },
};

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

let refreshing = null;

function refreshAccessToken() {
  const refresh = storage.get(REFRESH_KEY);
  if (!refresh) return Promise.resolve(false);
  refreshing ??= fetch(`${BASE}/auth/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  })
    .then(async (res) => {
      if (!res.ok) return false;
      session.save(await res.json());
      return true;
    })
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

const toQuery = (params) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params || {})) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

async function send(method, path, { params, body, signal }, withAuth) {
  const headers = {};
  const token = withAuth ? storage.get(ACCESS_KEY) : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  return fetch(`${BASE}${path}${toQuery(params)}`, {
    method,
    headers,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    signal,
  });
}

export async function request(method, path, options = {}) {
  let res;
  try {
    res = await send(method, path, options, true);
    if (res.status === 401 && session.hasToken()) {
      // Expired session: refresh and retry; if that fails, carry on signed out so
      // public pages still load instead of dead-ending on a stale token.
      const renewed = await refreshAccessToken();
      if (!renewed) session.clear();
      res = await send(method, path, options, renewed);
    }
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new ApiError("We could not reach hayfeed.pk. Check your connection and try again.", 0);
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const fallback =
      res.status === 401
        ? "Please sign in to continue."
        : res.status === 429
          ? "Too many attempts. Wait a minute and try again."
          : "Something went wrong. Please try again.";
    throw new ApiError(data?.message || fallback, res.status, data);
  }
  return data;
}

export const api = {
  get: (path, params, options) => request("GET", path, { ...options, params }),
  post: (path, body, options) => request("POST", path, { ...options, body: body ?? {} }),
  put: (path, body) => request("PUT", path, { body }),
  patch: (path, body) => request("PATCH", path, { body }),
  delete: (path) => request("DELETE", path),
};

export async function uploadImage(file) {
  const form = new FormData();
  form.append("file", file);
  return request("POST", "/uploads/", { body: form });
}

// Record access for the dashboards: list / filter / get / create / update / delete per resource.
const resource = (path) => ({
  list: (options = {}) => api.get(`/${path}/`, options),
  filter: (query = {}, options = {}) => api.get(`/${path}/`, { ...query, ...options }),
  get: (id) => api.get(`/${path}/${id}/`),
  create: (body) => api.post(`/${path}/`, body),
  update: (id, body) => api.patch(`/${path}/${id}/`, body),
  delete: (id) => api.delete(`/${path}/${id}/`),
});

export const db = {
  entities: {
    Category: resource("categories"),
    SubscriptionPlan: resource("plans"),
    Listing: resource("listings"),
    SellerProfile: resource("seller-profiles"),
    Order: resource("orders"),
    Inquiry: resource("inquiries"),
    Review: resource("reviews"),
    Subscription: resource("subscriptions"),
    User: resource("users"),
  },
};
