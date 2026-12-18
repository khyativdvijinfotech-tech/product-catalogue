import apiClient from "../../api/apiClient";

export async function createCheckoutSessionRequest(products, couponCode) {
  const body = { products };

  if (couponCode) {
    body.couponCode = couponCode;
  }

  const response = await apiClient.post("/checkout/session", body);
  return response.data;
}

export async function validateCouponRequest(products, couponCode) {
  const response = await apiClient.post("/checkout/coupon/validate", {
    products,
    couponCode,
  });
  return response.data;
}

export async function completeCheckoutSessionRequest(sessionId) {
  const response = await apiClient.post(
    `/checkout/session/${encodeURIComponent(sessionId)}/complete`,
  );
  return response.data;
}

export async function fetchMyOrdersRequest() {
  const response = await apiClient.get("/orders/my");
  return response.data;
}

export async function cancelMyOrderRequest(orderId) {
  const response = await apiClient.patch(`/orders/${orderId}/cancel`);
  return response.data;
}

export async function fetchAllOrdersRequest() {
  const response = await apiClient.get("/orders");
  return response.data;
}

export async function fetchPaymentHistoryByUserRequest() {
  const response = await apiClient.get("/orders/payments/by-user");
  return response.data;
}

export async function createRefundRequest(orderId, amount) {
  const body = amount === undefined ? {} : { amount };
  const response = await apiClient.post(`/refunds/${orderId}`, body);
  return response.data;
}

export async function fetchOrderByIdRequest(orderId) {
  const response = await apiClient.get(`/orders/${orderId}`);
  return response.data;
}

export async function updateOrderStatusRequest(orderId, status) {
  const response = await apiClient.patch(`/orders/${orderId}/status`, {
    status,
  });
  return response.data;
}
