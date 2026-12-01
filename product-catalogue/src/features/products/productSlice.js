import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import apiClient, {
  API_ENDPOINTS,
  getApiErrorMessage,
} from "../../api/apiClient";

const nonVegetarianGroceryNames =
  /\b(beef|chicken|fish|seafood|poultry|meat|eggs?)\b|(?:cat|dog)\s+food/i;

function isVegetarianProduct(product) {
  if (product.category !== "groceries") {
    return true;
  }

  return !nonVegetarianGroceryNames.test(product.title);
}

export const fetchProducts = createAsyncThunk(
  "products/fetchProducts",
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(API_ENDPOINTS.products);
      const data = response.data;

      if (!Array.isArray(data.products)) {
        return rejectWithValue("The product data was not in the expected format.");
      }

      return data.products.filter(isVegetarianProduct);
    } catch (error) {
      return rejectWithValue(
        getApiErrorMessage(error, "Could not fetch products. Please try again."),
      );
    }
  },
  {
    condition: (_, { getState }) => {
      const status = getState().products.status;
      return status !== "loading" && status !== "succeeded";
    },
  },
);

export const fetchUsdToInrRate = createAsyncThunk(
  "products/fetchUsdToInrRate",
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(API_ENDPOINTS.exchangeRate);
      const data = response.data;
      const rate = data.rates?.INR;

      if (typeof rate !== "number" || rate <= 0) {
        return rejectWithValue("The exchange rate data was not in the expected format.");
      }

      return { rate, date: data.date };
    } catch (error) {
      return rejectWithValue(
        getApiErrorMessage(
          error,
          "Could not fetch the USD to INR exchange rate.",
        ),
      );
    }
  },
  {
    condition: (_, { getState }) => {
      const status = getState().products.exchangeRateStatus;
      return status !== "loading" && status !== "succeeded";
    },
  },
);

const productSlice = createSlice({
  name: "products",
  initialState: {
    items: [],
    status: "idle",
    error: null,
    exchangeRate: null,
    exchangeRateDate: null,
    exchangeRateStatus: "idle",
    exchangeRateError: null,
  },
  reducers: {
    addProduct(state, action) {
      const nextId =
        state.items.reduce((highestId, product) => Math.max(highestId, product.id), 0) +
        1;
      state.items.unshift({ ...action.payload, id: nextId, rating: 0 });
    },
    updateProduct(state, action) {
      const productIndex = state.items.findIndex(
        (product) => product.id === action.payload.id,
      );
      if (productIndex !== -1) {
        state.items[productIndex] = {
          ...state.items[productIndex],
          ...action.payload,
        };
      }
    },
    deleteProduct(state, action) {
      state.items = state.items.filter(
        (product) => product.id !== action.payload,
      );
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error.message;
      })
      .addCase(fetchUsdToInrRate.pending, (state) => {
        state.exchangeRateStatus = "loading";
        state.exchangeRateError = null;
      })
      .addCase(fetchUsdToInrRate.fulfilled, (state, action) => {
        state.exchangeRateStatus = "succeeded";
        state.exchangeRate = action.payload.rate;
        state.exchangeRateDate = action.payload.date;
      })
      .addCase(fetchUsdToInrRate.rejected, (state, action) => {
        state.exchangeRateStatus = "failed";
        state.exchangeRateError = action.payload || action.error.message;
      });
  },
});

export const { addProduct, updateProduct, deleteProduct } =
  productSlice.actions;
export default productSlice.reducer;
