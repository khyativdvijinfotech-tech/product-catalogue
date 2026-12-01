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
    <main className="login-page">
      <form className="login-form" onSubmit={handleSubmit}>
        <h2>Sign in</h2>
        <p>Sign in to access your cart and wishlist.</p>
        <p className="login-demo-credentials">
          Admin: <strong>admin</strong> / <strong>admin123</strong>
          <br />
          User: <strong>user</strong> / <strong>user123</strong>
          User: <strong>user</strong> / <strong>user123</strong>
        </p>
        <label htmlFor="login-username">Username</label>
        <input
          id="login-username"
          name="username"
          autoComplete="username"
          required
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
        <label htmlFor="login-password">Password</label>
        <input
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
        <button type="submit" disabled={status === "loading"}>
          {status === "loading" ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}

export default LoginPage;
