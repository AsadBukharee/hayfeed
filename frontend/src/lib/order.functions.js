import { api } from "@/api/client";

export const placeOrder = ({ data }) => api.post("/checkout/", data);

export const updateOrderStatus = ({ data: { orderId, status, note } }) =>
  api.post(`/orders/${orderId}/status/`, { status, note: note || "" });

export const submitReview = ({ data }) => api.post("/reviews/submit/", data);
export const sendInquiry = ({ data }) => api.post("/inquiries/send/", data);
export const getBuyerOrders = () => api.get("/me/orders/");
