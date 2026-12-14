import apiClient from "../../api/apiClient";

export async function createOrderRequest(products) {
  const response = await apiClient.post("/orders", { products });
  return response.data;
}

export async function fetchMyOrdersRequest() {
  const response = await apiClient.get("/orders/my");
  return response.data;
}

export async function fetchAllOrdersRequest() {
  const response = await apiClient.get("/orders");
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
