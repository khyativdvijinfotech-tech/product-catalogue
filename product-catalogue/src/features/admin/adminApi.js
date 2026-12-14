import apiClient, { apiBaseUrl } from "../../api/apiClient";

const adminApiBaseUrl = apiBaseUrl.replace(/\/api\/v1\/?$/, "/api/admin");

export async function createAdminRequest(admin) {
  const response = await apiClient.post("/create-admin", admin, {
    baseURL: adminApiBaseUrl,
  });
  return response.data;
}
