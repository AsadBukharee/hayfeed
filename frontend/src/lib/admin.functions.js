import { api } from "@/api/client";

export const replyToInquiry = ({ data: { inquiryId, message } }) =>
  api.post(`/inquiries/${inquiryId}/reply/`, { message });

export const adminInviteUser = ({ data }) => api.post("/users/invite/", data);

export const setUserRole = ({ data: { userId, role } }) => api.post(`/users/${userId}/role/`, { role });

export const activateSubscription = ({ data: { id } }) => api.post(`/subscriptions/${id}/activate/`);
export const cancelSubscription = ({ data: { id } }) => api.post(`/subscriptions/${id}/cancel/`);
