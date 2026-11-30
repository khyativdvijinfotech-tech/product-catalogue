import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

const productsUrl = "https://dummyjson.com/products";
const exchangeRateUrl = "https://api.exchangerate-api.com/v4/latest/USD";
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
      const response = await fetch(productsUrl);

      if (!response.ok) {
        return rejectWithValue("Could not fetch products. Please try again.");
      }

      const data = await response.json();

      if (!Array.isArray(data.products)) {
        return rejectWithValue("The product data was not in the expected format.");
      }

      return data.products.filter(isVegetarianProduct);
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Something went wrong.",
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
      const response = await fetch(exchangeRateUrl);

      if (!response.ok) {
        return rejectWithValue("Could not fetch the USD to INR exchange rate.");
      }

      const data = await response.json();
      const rate = data.rates?.INR;

      if (typeof rate !== "number" || rate <= 0) {
        return rejectWithValue("The exchange rate data was not in the expected format.");
      }

      return { rate, date: data.date };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Something went wrong.",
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
  reducers: {},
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

export default productSlice.reducer;
