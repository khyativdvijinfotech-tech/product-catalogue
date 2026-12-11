import axios from "axios";
import { tokenStorageKey } from "../features/auth/authStorage";

export const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5000/api/v1";

export const API_ENDPOINTS = {
  products: "/products",
  exchangeRate: "https://api.exchangerate-api.com/v4/latest/USD",
};

const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 10000,
  headers: {
    Accept: "application/json",
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const requestOrigin = new URL(
      config.url,
      config.baseURL ?? apiBaseUrl,
    ).origin;
    const apiOrigin = new URL(apiBaseUrl).origin;
    const token = localStorage.getItem(tokenStorageKey);

    if (token && requestOrigin === apiOrigin) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    console.info(
      `[API request] ${config.method?.toUpperCase()} ${config.url}`,
    );
    return config;
  },
  (error) => {
    console.error("[API request setup error]", error);
    return Promise.reject(error);
  },
);

apiClient.interceptors.response.use(
  (response) => {
    console.info(
      `[API response] ${response.status} ${response.config.url}`,
    );
    return response;
  },
  (error) => {
    const status = error.response?.status ?? "network error";
    const url = error.config?.url ?? "unknown URL";
    console.error(`[API response error] ${status} ${url}`, error.message);
    return Promise.reject(error);
  },
);

export function getApiErrorMessage(error, fallbackMessage) {
  if (axios.isAxiosError(error)) {
    const serverMessage = error.response?.data?.message;

    if (typeof serverMessage === "string") {
      return serverMessage;
    }

    if (error.response) {
      return `Request failed with status ${error.response.status}.`;
    }

    if (error.request) {
      return "Could not connect to the server. Check your internet connection.";
    }
  }

  return error instanceof Error && error.message
    ? error.message
    : fallbackMessage;
}

export function getApiAssetUrl(path) {
  if (typeof path !== "string" || path.trim() === "") {
    return "";
  }

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return new URL(path, apiBaseUrl).href;
}

export default apiClient;
