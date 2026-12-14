import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { register } from "./authSlice";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getFormError({ name, email, password, confirmPassword }) {
  if (name.trim().length < 2 || name.trim().length > 80) {
    return "Name must be between 2 and 80 characters.";
  }

  if (!emailPattern.test(email.trim())) {
    return "Please enter a valid email address.";
  }

  if (password.length < 8) {
    return "Password must be at least 8 characters.";
  }

  if (password !== confirmPassword) {
    return "Passwords do not match.";
  }

  return null;
}

function RegisterPage({ onOpenLogin }) {
  const dispatch = useDispatch();
  const status = useSelector(
    (state) => state.auth.registrationStatus,
  );
  const serverError = useSelector(
    (state) => state.auth.registrationError,
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationError = getFormError({
      name,
      email,
      password,
      confirmPassword,
    });

    if (validationError) {
      setFormError(validationError);
      return;
    }

    setFormError(null);

    try {
      await dispatch(
        register({
          name: name.trim(),
          email: email.trim(),
          password,
        }),
      ).unwrap();
    } catch {
      // The rejected thunk stores the API error in Redux.
    }
  };

  const isLoading = status === "loading";
  const isSucceeded = status === "succeeded";

  return (
    <main className="grid min-h-[calc(100vh-60px)] place-items-center py-8">
      <form
        className="grid w-full max-w-[380px] gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-background)] p-7 shadow-lg"
        onSubmit={handleSubmit}
        noValidate
      >
        <h2 className="text-xl font-semibold">Create account</h2>
        <p className="text-[var(--muted-color)]">
          Register to access your cart and wishlist.
        </p>

        <label className="text-sm font-medium" htmlFor="register-name">
          Name
        </label>
        <input
          className="rounded-md border border-[var(--border-color)] bg-[var(--surface-background)] px-3 py-2 text-[var(--text-color)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          id="register-name"
          name="name"
          type="text"
          autoComplete="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />

        <label className="text-sm font-medium" htmlFor="register-email">
          Email
        </label>
        <input
          className="rounded-md border border-[var(--border-color)] bg-[var(--surface-background)] px-3 py-2 text-[var(--text-color)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          id="register-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <label className="text-sm font-medium" htmlFor="register-password">
          Password
        </label>
        <input
          className="rounded-md border border-[var(--border-color)] bg-[var(--surface-background)] px-3 py-2 text-[var(--text-color)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          id="register-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        <label
          className="text-sm font-medium"
          htmlFor="register-confirm-password"
        >
          Confirm Password
        </label>
        <input
          className="rounded-md border border-[var(--border-color)] bg-[var(--surface-background)] px-3 py-2 text-[var(--text-color)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          id="register-confirm-password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />

        {(formError || serverError) && (
          <p className="login-error" role="alert">
            {formError || serverError}
          </p>
        )}

        {isSucceeded && (
          <p className="text-green-600" role="status">
            Account created successfully. You can now sign in.
          </p>
        )}

        <button
          className="rounded-md bg-blue-600 px-4 py-2.5 font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-70"
          type="submit"
          disabled={isLoading}
        >
          {isLoading ? "Creating account..." : "Create account"}
        </button>

        <button
          className="text-sm text-blue-600 hover:underline"
          type="button"
          onClick={onOpenLogin}
        >
          Already have an account? Sign in
        </button>
      </form>
    </main>
  );
}

export default RegisterPage;
