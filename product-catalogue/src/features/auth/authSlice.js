import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { isAxiosError } from "axios";
import { loginRequest, registerRequest } from "./authApi";
import { tokenStorageKey, userStorageKey } from "./authStorage";

export { tokenStorageKey, userStorageKey };

function loadStoredAuth() {
  try {
    const token = localStorage.getItem(tokenStorageKey);
    const storedUser = localStorage.getItem(userStorageKey);
    const user = storedUser ? JSON.parse(storedUser) : null;
    const isAuthenticated =
      Boolean(token) &&
      user &&
      typeof user === "object" &&
      typeof user.email === "string" &&
      (user.role === "admin" || user.role === "user");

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

export const login = createAsyncThunk(
  "auth/login",
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await loginRequest(credentials);
      const token = response?.data?.token;
      const user = response?.data?.user;

      if (
        typeof token !== "string" ||
        typeof user?.email !== "string" ||
        !["admin", "user"].includes(user.role)
      ) {
        return rejectWithValue("The login response was not in the expected format.");
      }

      return { token, user };
    } catch (error) {
      const message = isAxiosError(error)
        ? error.response?.data?.message
        : null;
      return rejectWithValue(
        typeof message === "string" ? message : "Unable to sign in. Try again.",
      );
    }
  },
);

export const register = createAsyncThunk(
  "auth/register",
  async (registration, { rejectWithValue }) => {
    try {
      const response = await registerRequest(registration);
      const user = response?.data?.user;

      if (
        typeof user?.email !== "string" ||
        !["admin", "user"].includes(user.role)
      ) {
        return rejectWithValue(
          "The registration response was not in the expected format.",
        );
      }

      return user;
    } catch (error) {
      const message = isAxiosError(error)
        ? error.response?.data?.message
        : null;
      return rejectWithValue(
        typeof message === "string"
          ? message
          : "Unable to create your account. Try again.",
      );
    }
  },
);

const authSlice = createSlice({
  name: "auth",
  initialState: {
    ...loadStoredAuth(),
    status: "idle",
    error: null,
    registrationStatus: "idle",
    registrationError: null,
  },
  reducers: {
    logout(state) {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.status = "idle";
      state.error = null;
      state.registrationStatus = "idle";
      state.registrationError = null;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(login.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.status = "succeeded";
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error.message;
      })
      .addCase(register.pending, (state) => {
        state.registrationStatus = "loading";
        state.registrationError = null;
      })
      .addCase(register.fulfilled, (state) => {
        state.registrationStatus = "succeeded";
        state.registrationError = null;
      })
      .addCase(register.rejected, (state, action) => {
        state.registrationStatus = "failed";
        state.registrationError =
          action.payload || action.error.message;
      });
  },
});

export const { logout } = authSlice.actions;

export default authSlice.reducer;
