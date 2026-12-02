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

Click **Switch to dark mode** or **Switch to light mode** to try it.
Authentication state is managed separately with Redux Toolkit.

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
  api/
    apiClient.js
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

1. `src/api/apiClient.js` creates one Axios instance, sets a timeout and JSON
   headers, and stores both API endpoint URLs.
2. Its request interceptor logs outgoing requests. Its response interceptor
   logs successful responses and reports HTTP or network errors. The shared
   `getApiErrorMessage` helper turns Axios failures into readable messages.
3. `src/features/products/productSlice.js` uses the Axios instance in
   `createAsyncThunk` to load products and the USD-to-INR rate.
4. The products slice's `extraReducers` handle pending, fulfilled, and
   rejected thunk actions to update loading, data, and error state.
5. `src/store.js` registers the products reducer alongside the wishlist
   reducer.
6. `src/main.jsx` wraps the app in React Redux's `Provider` and passes it the
   configured store.
7. `src/App.jsx` dispatches the API thunks when the app loads.
8. `src/features/products/ProductList.jsx` reads products, status, errors, and
   wishlist IDs with `useSelector`. It uses `useDispatch` for wishlist actions
   and retrying a failed request.
9. The product list displays a loading message, a retryable error message, or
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

## Authentication and roles

The demo login has two hard-coded accounts:

- Admin: `admin` / `admin123`
- User: `user` / `user123`

Redux stores the signed-in user and role. Cart and wishlist require a signed-in
user; the Admin Dashboard and product management controls require the Admin
role. Admin add/edit/delete changes are held in Redux for the current session
and are not saved to the remote products API.

The demo token and user are stored in local storage and cleared by **Sign out**.
The token is not server-issued, and client-side roles are not secure: a user
can modify browser state. Use server-side authentication and authorization
before using this flow with real accounts or data.

## Learning Tailwind CSS in this project

Tailwind is enabled through the Vite plugin and imported in `src/index.css`.
The first styling pass is intentionally limited to three existing components:

1. The header in `src/App.jsx` uses flex and grid utilities to arrange the
   navigation, with responsive alignment and hover/focus states for buttons.
2. `src/features/auth/LoginPage.jsx` uses spacing, grid, width, border, shadow,
   and focus utilities to style the form without changing its behavior.
3. `src/features/products/ProductList.jsx` uses a responsive grid for the
   catalogue and hover, spacing, and shadow utilities for product cards.

Try adjusting utilities such as `gap-5`, `p-4`, or `lg:grid-cols-3` to see how
spacing and responsive layout change. Existing CSS remains in place for other
parts of the app that have not yet been converted.

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
