import apiClient, { apiBaseUrl } from "../../api/apiClient";

const authApiBaseUrl = apiBaseUrl.replace(/\/api\/v1\/?$/, "/api/auth");

export async function registerRequest(registration) {
  const response = await apiClient.post("/register", registration, {
    baseURL: authApiBaseUrl,
  });
  return response.data;
}

export async function loginRequest(credentials) {
  const response = await apiClient.post("/auth/login", credentials);
  return response.data;
}
