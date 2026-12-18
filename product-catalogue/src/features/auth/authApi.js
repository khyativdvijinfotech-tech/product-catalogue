import apiClient, { apiBaseUrl } from "../../api/apiClient";

const authApiBaseUrl = apiBaseUrl.replace(/\/api\/v1\/?$/, "/api/auth");

export async function registerRequest(registration) {
  const response = await apiClient.post("/register", registration, {
    baseURL: authApiBaseUrl,
  });
  return response.data;
}

export async function loginRequest(credentials) {
  const response = await apiClient.post("/auth/login", credentials, {
    _skipAuthRefresh: true,
  });
  return response.data;
}

export async function forgotPasswordRequest(email) {
  const response = await apiClient.post("/auth/forgot-password", { email });
  return response.data;
}

export async function verifyOtpRequest(email, otp) {
  const response = await apiClient.post("/auth/verify-otp", { email, otp });
  return response.data;
}

export async function resetPasswordRequest(password, resetToken) {
  const response = await apiClient.post("/auth/reset-password", {
    password,
    resetToken,
  });
  return response.data;
}
