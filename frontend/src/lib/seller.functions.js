import { api } from "@/api/client";

export const getSellerWorkspace = () => api.get("/seller/workspace/");
export const getMySellerProfile = () => api.get("/seller/profile/");
export const saveSellerProfile = ({ data }) => api.put("/seller/profile/", data);

export const saveListing = ({ data: { id, ...listing } }) =>
  api.post(id ? `/seller/listings/${id}/` : "/seller/listings/", listing);

export const setListingStatus = ({ data: { id, action } }) =>
  api.post(`/seller/listings/${id}/action/`, { action });

export const requestSubscription = ({ data }) => api.post("/seller/subscriptions/", data);
