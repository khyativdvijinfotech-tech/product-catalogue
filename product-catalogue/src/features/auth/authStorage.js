export const tokenStorageKey = "token";
export const refreshTokenStorageKey = "refreshToken";
export const userStorageKey = "product-catalogue-auth-user";

export const authTokensRefreshedEvent = "auth-tokens-refreshed";
export const authSessionExpiredEvent = "auth-session-expired";

export function storeAuthTokens(token, refreshToken) {
  localStorage.setItem(tokenStorageKey, token);
  localStorage.setItem(refreshTokenStorageKey, refreshToken);
  window.dispatchEvent(
    new CustomEvent(authTokensRefreshedEvent, {
      detail: { token, refreshToken },
    }),
  );
}

export function clearAuthSession() {
  localStorage.removeItem(tokenStorageKey);
  localStorage.removeItem(refreshTokenStorageKey);
  localStorage.removeItem(userStorageKey);
  window.location.hash = "#login";
  window.dispatchEvent(new Event(authSessionExpiredEvent));
}
