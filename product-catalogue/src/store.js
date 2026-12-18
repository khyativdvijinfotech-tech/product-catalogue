import { configureStore, createSlice } from "@reduxjs/toolkit";
import authReducer, {
  refreshTokenStorageKey,
  tokenStorageKey,
  userStorageKey,
} from "./features/auth/authSlice";
import productsReducer from "./features/products/productSlice";

const wishlistStorageKey = "product-catalogue-api-wishlist";

function loadWishlist() {
  try {
    const savedWishlist = localStorage.getItem(wishlistStorageKey);
    if (savedWishlist === null) {
      return [];
    }

    const parsedWishlist = JSON.parse(savedWishlist);
    if (!Array.isArray(parsedWishlist)) {
      return [];
    }

    return [...new Set(parsedWishlist.filter(Number.isInteger))];
  } catch (error) {
    console.error("Could not load wishlist:", error);
    return [];
  }
}

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState: {
    productIds: loadWishlist(),
  },
  reducers: {
    toggleWishlist(state, action) {
      const productId = action.payload;
      const isAlreadyAdded = state.productIds.includes(productId);

      if (isAlreadyAdded) {
        state.productIds = state.productIds.filter((id) => id !== productId);
      } else {
        state.productIds.push(productId);
      }
    },
    removeFromWishlist(state, action) {
      state.productIds = state.productIds.filter((id) => id !== action.payload);
    },
    clearWishlist(state) {
      state.productIds = [];
    },
  },
});

export const { toggleWishlist, removeFromWishlist, clearWishlist } =
  wishlistSlice.actions;

export const store = configureStore({
  reducer: {
    auth: authReducer,
    wishlist: wishlistSlice.reducer,
    products: productsReducer,
  },
});

store.subscribe(() => {
  try {
    const state = store.getState();
    const productIds = state.wishlist.productIds;
    localStorage.setItem(wishlistStorageKey, JSON.stringify(productIds));

    if (state.auth.isAuthenticated) {
      localStorage.setItem(tokenStorageKey, state.auth.token);
      localStorage.setItem(
        refreshTokenStorageKey,
        state.auth.refreshToken,
      );
      localStorage.setItem(userStorageKey, JSON.stringify(state.auth.user));
    } else {
      localStorage.removeItem(tokenStorageKey);
      localStorage.removeItem(refreshTokenStorageKey);
      localStorage.removeItem(userStorageKey);
    }
  } catch (error) {
    console.error("Could not save application state to local storage:", error);
  }
});
