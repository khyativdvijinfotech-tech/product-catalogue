import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import apiClient, { getApiErrorMessage } from "../../api/apiClient";
import {
  createProduct as createProductRequest,
  deleteProduct as deleteProductRequest,
  getProductById,
  getProducts as getProductsRequest,
  updateProduct as updateProductRequest,
} from "./productsApi";

function getErrorMessage(error, fallback) {
  return getApiErrorMessage(error, fallback);
}

function createQueryKey(params = {}) {
  return JSON.stringify(
    Object.fromEntries(
      Object.entries(params)
        .filter(([, value]) => value !== undefined && value !== "")
        .sort(([first], [second]) => first.localeCompare(second)),
    ),
  );
}

export const fetchProducts = createAsyncThunk(
  "products/fetchProducts",
  async (params = {}, { rejectWithValue }) => {
    try {
      const result = await getProductsRequest(params);

      if (
        !Array.isArray(result.products) ||
        typeof result.totalProducts !== "number" ||
        typeof result.totalPages !== "number"
      ) {
        return rejectWithValue("The product response was not in the expected format.");
      }

      return { result, queryKey: createQueryKey(params) };
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Could not load products. Please try again."),
      );
    }
  },
  {
    condition: (params = {}, { getState }) => {
      const products = getState().products;
      const queryKey = createQueryKey(params);
      const sameRequest = products.listQueryKey === queryKey;

      return !(sameRequest && products.status === "loading");
    },
  },
);

export const fetchProductById = createAsyncThunk(
  "products/fetchProductById",
  async (id, { rejectWithValue }) => {
    try {
      return await getProductById(id);
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Could not load this product."),
      );
    }
  },
  {
    condition: (id, { getState }) => {
      const detail = getState().products.details[id];
      return !detail || (detail.status !== "loading" && detail.status !== "succeeded");
    },
  },
);

export const createProduct = createAsyncThunk(
  "products/createProduct",
  async (product, { rejectWithValue }) => {
    try {
      return await createProductRequest(product);
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Could not create the product."),
      );
    }
  },
);

export const updateProduct = createAsyncThunk(
  "products/updateProduct",
  async ({ id, product }, { rejectWithValue }) => {
    try {
      return await updateProductRequest(id, product);
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Could not update the product."),
      );
    }
  },
);

export const deleteProduct = createAsyncThunk(
  "products/deleteProduct",
  async (id, { rejectWithValue }) => {
    try {
      return await deleteProductRequest(id);
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Could not delete the product."),
      );
    }
  },
);

export const fetchUsdToInrRate = createAsyncThunk(
  "products/fetchUsdToInrRate",
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(
        "https://api.exchangerate-api.com/v4/latest/USD",
      );
      const rate = response.data.rates?.INR;

      if (typeof rate !== "number" || rate <= 0) {
        return rejectWithValue("The exchange rate data was not in the expected format.");
      }

      return { rate, date: response.data.date };
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Could not fetch the USD to INR exchange rate."),
      );
    }
  },
);

const initialState = {
  items: [],
  byMongoId: {},
  details: {},
  status: "idle",
  error: null,
  listQueryKey: null,
  listRequestId: null,
  totalProducts: 0,
  totalPages: 0,
  currentPage: 1,
  limit: 10,
  mutationStatus: "idle",
  mutationError: null,
  exchangeRate: null,
  exchangeRateDate: null,
  exchangeRateStatus: "idle",
  exchangeRateError: null,
};

function cacheProduct(state, product) {
  if (product?._id) {
    state.byMongoId[product._id] = product;
  }
}

const productSlice = createSlice({
  name: "products",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.listQueryKey = createQueryKey(action.meta.arg);
        state.listRequestId = action.meta.requestId;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return;

        const { result } = action.payload;
        state.status = "succeeded";
        state.listRequestId = null;
        state.items = result.products;
        result.products.forEach((product) => cacheProduct(state, product));
        state.totalProducts = result.totalProducts;
        state.totalPages = result.totalPages;
        state.currentPage = result.currentPage;
        state.limit = result.limit;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        if (
          action.meta.condition ||
          state.listRequestId !== action.meta.requestId
        ) {
          return;
        }

        state.status = "failed";
        state.listRequestId = null;
        state.error = action.payload || action.error.message;
      })
      .addCase(fetchProductById.pending, (state, action) => {
        state.details[action.meta.arg] = { status: "loading", error: null };
      })
      .addCase(fetchProductById.fulfilled, (state, action) => {
        const product = action.payload;
        cacheProduct(state, product);
        state.details[product._id] = {
          product,
          status: "succeeded",
          error: null,
        };
      })
      .addCase(fetchProductById.rejected, (state, action) => {
        if (action.meta.condition) return;
        state.details[action.meta.arg] = {
          product: null,
          status: "failed",
          error: action.payload || action.error.message,
        };
      })
      .addCase(createProduct.pending, (state) => {
        state.mutationStatus = "loading";
        state.mutationError = null;
      })
      .addCase(createProduct.fulfilled, (state, action) => {
        state.mutationStatus = "succeeded";
        cacheProduct(state, action.payload);
      })
      .addCase(createProduct.rejected, (state, action) => {
        state.mutationStatus = "failed";
        state.mutationError = action.payload || action.error.message;
      })
      .addCase(updateProduct.pending, (state) => {
        state.mutationStatus = "loading";
        state.mutationError = null;
      })
      .addCase(updateProduct.fulfilled, (state, action) => {
        const product = action.payload;
        state.mutationStatus = "succeeded";
        cacheProduct(state, product);
        state.items = state.items.map((item) =>
          item._id === product._id ? product : item,
        );
        state.details[product._id] = {
          product,
          status: "succeeded",
          error: null,
        };
      })
      .addCase(updateProduct.rejected, (state, action) => {
        state.mutationStatus = "failed";
        state.mutationError = action.payload || action.error.message;
      })
      .addCase(deleteProduct.pending, (state) => {
        state.mutationStatus = "loading";
        state.mutationError = null;
      })
      .addCase(deleteProduct.fulfilled, (state, action) => {
        const product = action.payload;
        state.mutationStatus = "succeeded";
        state.items = state.items.filter((item) => item._id !== product._id);
        delete state.byMongoId[product._id];
        delete state.details[product._id];
      })
      .addCase(deleteProduct.rejected, (state, action) => {
        state.mutationStatus = "failed";
        state.mutationError = action.payload || action.error.message;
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

export default productSlice.reducer;
