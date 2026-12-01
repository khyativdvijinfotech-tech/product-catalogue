import { createSlice } from "@reduxjs/toolkit";

const users = [
  { username: "admin", password: "admin123", role: "Admin" },
  { username: "user", password: "user123", role: "User" },
];
export const tokenStorageKey = "token";
export const userStorageKey = "product-catalogue-auth-user";

function loadStoredAuth() {
  try {
    const token = localStorage.getItem(tokenStorageKey);
    const storedUser = localStorage.getItem(userStorageKey);
    const user = storedUser ? JSON.parse(storedUser) : null;
    const isAuthenticated =
      Boolean(token) &&
      user &&
      typeof user === "object" &&
      typeof user.username === "string" &&
      (user.role === "Admin" || user.role === "User");

    return {
      user: isAuthenticated ? user : null,
      token: isAuthenticated ? token : null,
      isAuthenticated: Boolean(isAuthenticated),
    };
  } catch (error) {
    console.error("Could not load authentication state.", error);
    return { user: null, token: null, isAuthenticated: false };
  }
}

const authSlice = createSlice({
  name: "auth",
  initialState: {
    ...loadStoredAuth(),
    status: "idle",
    error: null,
  },
  reducers: {
    loginStarted(state) {
      state.status = "loading";
      state.error = null;
    },
    loginSucceeded(state, action) {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.isAuthenticated = true;
      state.status = "succeeded";
      state.error = null;
    },
    loginFailed(state, action) {
      state.status = "failed";
      state.error = action.payload;
    },
    logout(state) {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.status = "idle";
      state.error = null;
    },
  },
});

export const { loginStarted, loginSucceeded, loginFailed, logout } =
  authSlice.actions;

export function login({ username, password }) {
  return (dispatch) => {
    dispatch(loginStarted());
    const matchedUser = users.find(
      (user) => user.username === username.trim() && user.password === password,
    );

    if (!matchedUser) {
      dispatch(loginFailed("Username or password is incorrect."));
      return false;
    }

    dispatch(
      loginSucceeded({
        user: { username: matchedUser.username, role: matchedUser.role },
        token: `demo-${crypto.randomUUID()}`,
      }),
    );
    return true;
  };
}

export default authSlice.reducer;
