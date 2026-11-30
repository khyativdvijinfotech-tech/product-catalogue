import { configureStore, createSlice } from "@reduxjs/toolkit";
import products from "./data/products.json";

const wishlistStorageKey = "product-catalogue-wishlist";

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

    // Keep only product ids that exist in the catalogue.
    return parsedWishlist.filter((id) =>
      products.some((product) => product.id === id),
    );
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
    wishlist: wishlistSlice.reducer,
  },
});

store.subscribe(() => {
  try {
    const productIds = store.getState().wishlist.productIds;
    localStorage.setItem(wishlistStorageKey, JSON.stringify(productIds));
  } catch (error) {
    console.error("Could not save wishlist:", error);
  }
});
