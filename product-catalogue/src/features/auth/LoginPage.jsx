import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { login } from "./authSlice";

function LoginPage({
  onLoginSuccess,
  onOpenRegister,
  onOpenForgotPassword,
}) {
  const dispatch = useDispatch();
  const status = useSelector((state) => state.auth.status);
  const error = useSelector((state) => state.auth.error);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      await dispatch(login({ email, password })).unwrap();
      onLoginSuccess?.();
    } catch {
      // The rejected thunk stores the API error in Redux for display below.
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
        <label className="text-sm font-medium" htmlFor="login-email">
          Email
        </label>
        <input
          className="rounded-md border border-[var(--border-color)] bg-[var(--surface-background)] px-3 py-2 text-[var(--text-color)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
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
        <button
          className="text-sm text-blue-600 hover:underline"
          type="button"
          onClick={onOpenForgotPassword}
        >
          Forgot Password?
        </button>
        <button
          className="text-sm text-blue-600 hover:underline"
          type="button"
          onClick={onOpenRegister}
        >
          New user? Create an account
        </button>
      </form>
    </main>
  );
}

export default LoginPage;
