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

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
