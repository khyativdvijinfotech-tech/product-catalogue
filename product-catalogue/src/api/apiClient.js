import axios from "axios";
import {
  clearAuthSession,
  refreshTokenStorageKey,
  storeAuthTokens,
  tokenStorageKey,
} from "../features/auth/authStorage";

export const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5000/api/v1";

export const API_ENDPOINTS = {
  products: "/products",
};

const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 10000,
  headers: {
    Accept: "application/json",
  },
});

let refreshPromise = null;

function refreshAccessToken() {
  if (refreshPromise) {
    return refreshPromise;
  }

  const refreshToken = localStorage.getItem(refreshTokenStorageKey);

  if (!refreshToken) {
    return Promise.reject(new Error("A refresh token is required."));
  }

  refreshPromise = apiClient
    .post(
      "/auth/refresh",
      { refreshToken },
      { _skipAuthRefresh: true },
    )
    .then((response) => {
      const token = response?.data?.data?.token;
      const newRefreshToken = response?.data?.data?.refreshToken;

      if (
        typeof token !== "string" ||
        typeof newRefreshToken !== "string"
      ) {
        throw new Error("The refresh response was not in the expected format.");
      }

      storeAuthTokens(token, newRefreshToken);
      return token;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

apiClient.interceptors.request.use(
  (config) => {
    const requestOrigin = new URL(
      config.url,
      config.baseURL ?? apiBaseUrl,
    ).origin;
    const apiOrigin = new URL(apiBaseUrl).origin;
    const token = localStorage.getItem(tokenStorageKey);

    if (
      token &&
      requestOrigin === apiOrigin &&
      !config._skipAuthRefresh
    ) {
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
  async (error) => {
    const responseStatus = error.response?.status;
    const config = error.config;

    if (
      responseStatus === 401 &&
      config &&
      typeof config.headers?.Authorization === "string" &&
      !config._retry &&
      !config._skipAuthRefresh
    ) {
      config._retry = true;

      try {
        const token = await refreshAccessToken();
        config.headers.Authorization = `Bearer ${token}`;
        return apiClient(config);
      } catch (refreshError) {
        if (
          refreshError.response?.status === 401 ||
          refreshError.message === "A refresh token is required."
        ) {
          clearAuthSession();
        }
        return Promise.reject(error);
      }
    }

    const status = responseStatus ?? "network error";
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
