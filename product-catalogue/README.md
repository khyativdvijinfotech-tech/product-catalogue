# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

## Backend API

A standalone Express API is available in [`backend/`](./backend/). Setup
commands, the complete backend structure, and file-by-file explanations are in
[`backend/README.md`](./backend/README.md). It provides MongoDB-backed
registration/login, role-protected Product CRUD, and public product listing and
detail APIs.

The frontend uses `http://localhost:5000/api/v1` by default. Set
`VITE_API_BASE_URL` in a frontend `.env` file to point it at another API base
URL. Run the backend and frontend on their configured local ports; set
`CLIENT_ORIGINS` in the backend environment if the frontend origin differs
from the default.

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

## Redux Toolkit: Backend Product API

### Folder structure

```text
src/
  api/
    apiClient.js
  features/
    auth/
      authApi.js
      authSlice.js
      authStorage.js
    products/
      productsApi.js
      productSlice.js
      ProductList.jsx
      ProductDetails.jsx
  utils/
    formatPrice.js
  store.js
  main.jsx
  App.jsx
```

`src/features/products/productsApi.js` provides Axios service functions for
list, details, create, update, and delete requests. `productSlice.js` uses
Redux Toolkit async thunks to store list/detail/mutation loading and error
states plus pagination metadata. `ProductList.jsx` displays the server-paged
catalogue and filter controls; `ProductDetails.jsx` loads the selected product.

The listing filters (`category`, `minPrice`, `maxPrice`), page number, and
selected page size are sent to the backend. `src/api/apiClient.js` attaches a
stored bearer token only to requests sent to the configured backend origin.
Product reads are public; the API itself verifies the token and admin role for
write operations. The page hides create/edit/delete controls from non-admins
as a usability measure, not as a security boundary.

## Authentication and roles

The sign-in form calls the backend `POST /api/v1/auth/login` with email and
password. Redux stores the server-issued JWT and user, and the API client sends
the JWT as a Bearer token to backend requests. Sign out removes the stored
credentials. Product creation, update, and deletion are sent to the backend and
require an account whose signed JWT role is `admin`; new registrations default
to `user`. Assign admin roles only through a trusted administrative process,
then sign in again to receive a token with the updated role.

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
