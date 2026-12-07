import { api } from "@/api/client";

// Every function takes `{ data }` so pages call them the same way with or without arguments.

export const getHomeData = () => api.get("/home/");
export const getStats = () => api.get("/stats/");
export const getConfig = () => api.get("/config/");
export const getCategories = () => api.get("/categories/", { sort: "sort_order", limit: 40 });
export const getPlans = () => api.get("/plans/", { sort: "price_monthly", limit: 10 });

export const searchListings = ({ data = {} } = {}) => {
  const { verified, min, max, ...rest } = data;
  return api.get("/catalog/listings/", {
    ...rest,
    verifiedOnly: rest.verifiedOnly ?? verified,
    minPrice: rest.minPrice ?? min,
    maxPrice: rest.maxPrice ?? max,
  });
};

export const getListingPage = ({ data }) => api.get(`/catalog/listings/${data.id}/`);
export const getSellerPage = ({ data }) => api.get(`/catalog/sellers/${data.id}/`);
