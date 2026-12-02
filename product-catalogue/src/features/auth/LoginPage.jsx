import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { login } from "./authSlice";

function LoginPage({ onLoginSuccess }) {
  const dispatch = useDispatch();
  const status = useSelector((state) => state.auth.status);
  const error = useSelector((state) => state.auth.error);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    if (dispatch(login({ username, password }))) {
      onLoginSuccess?.();
    }
  };

  return (
    <main className="grid min-h-[calc(100vh-60px)] place-items-center py-8">
      <form
        className="grid w-full max-w-[380px] gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-background)] p-7 shadow-lg"
        onSubmit={handleSubmit}
      >
        <h2 className="text-xl font-semibold">Sign in</h2>
        <p className="text-[var(--muted-color)]">
          Sign in to access your cart and wishlist.
        </p>
        <p className="rounded-md bg-[var(--page-background)] p-3 text-sm text-[var(--text-color)]">
          Admin: <strong>admin</strong> / <strong>admin123</strong>
          <br />
          User: <strong>user</strong> / <strong>user123</strong>
          User: <strong>user</strong> / <strong>user123</strong>
        </p>
        <label className="text-sm font-medium" htmlFor="login-username">
          Username
        </label>
        <input
          className="rounded-md border border-[var(--border-color)] bg-[var(--surface-background)] px-3 py-2 text-[var(--text-color)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          id="login-username"
          name="username"
          autoComplete="username"
          required
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
        <label className="text-sm font-medium" htmlFor="login-password">
          Password
        </label>
        <input
          className="rounded-md border border-[var(--border-color)] bg-[var(--surface-background)] px-3 py-2 text-[var(--text-color)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}
        <button
          className="rounded-md bg-blue-600 px-4 py-2.5 font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-70"
          type="submit"
          disabled={status === "loading"}
        >
          {status === "loading" ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}

export default LoginPage;
