import apiClient from "../../api/apiClient";

export async function loginRequest(credentials) {
  const response = await apiClient.post("/auth/login", credentials);
  return response.data;
}
