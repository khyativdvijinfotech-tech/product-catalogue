# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## Context API: Theme Switching

The catalogue uses React Context API to share the selected theme without passing
it through every component as a prop:

- `ThemeProvider` stores the theme and provides it to the app.
- `useTheme` reads the shared theme and toggle function with `useContext`.
- `App` applies the theme to the page, while `ThemeToggle` changes it.

Click **Switch to dark mode** or **Switch to light mode** to try it. The
authentication use case can be added as a separate context later.

## Redux Toolkit: Wishlist

The wishlist is managed with Redux Toolkit:

- `src/store.js` creates the Redux store and wishlist slice.
- `App.jsx` uses `useSelector` to read wishlist product ids.
- `useDispatch` is used to add, remove, or clear wishlist items.
- Wishlist ids are saved in `localStorage`, so they remain after a page refresh.

This keeps the wishlist state separate from the local component state used for
search, filters, cart, and the currently open page.

## Redux Toolkit: Products API

The catalogue loads product data from `https://dummyjson.com/products` with
Redux Toolkit's `createAsyncThunk`.

### Folder structure

```text
src/
  features/
    products/
      productSlice.js
      ProductList.jsx
  utils/
    formatPrice.js
  store.js
  main.jsx
  App.jsx
```

### How the API flow works

1. `src/features/products/productSlice.js` defines `fetchProducts` with
   `createAsyncThunk`. It requests the API, checks the response, and returns
   the products array.
2. The same file creates the products slice. Its `extraReducers` handle the
   pending, fulfilled, and rejected thunk actions to update `status`, `items`,
   and `error`.
3. `src/store.js` registers the products reducer alongside the wishlist
   reducer.
4. `src/main.jsx` wraps the app in React Redux's `Provider` and passes it the
   configured store.
5. `src/App.jsx` dispatches `fetchProducts` when the app loads.
6. `src/features/products/ProductList.jsx` reads products, status, errors, and
   wishlist IDs with `useSelector`. It uses `useDispatch` for wishlist actions
   and retrying a failed request.
7. The product list displays a loading message, a retryable error message, or
   the products. Search, category, price filters, cart, and wishlist continue
   to work with the API's product data.

DummyJSON returns prices without a currency code, so the app treats them as USD.
It fetches the latest USD-to-INR rate from
`https://api.exchangerate-api.com/v4/latest/USD` and converts catalogue
prices, cart totals, and price filters into INR. The current rate and its date
are shown above the catalogue. If the exchange-rate request fails, the app
shows an error and lets the user retry. The API data uses `title` and
`thumbnail` for product names and images.
Non-vegetarian grocery items (including meat, fish, and eggs) and pet food are
filtered out of the catalogue.

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
