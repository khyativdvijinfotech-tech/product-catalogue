import { useState } from "react";
import { createAdminRequest } from "./adminApi";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getFormError({ name, email, password }) {
  if (name.trim().length < 2 || name.trim().length > 80) {
    return "Name must be between 2 and 80 characters.";
  }

  if (!emailPattern.test(email.trim())) {
    return "Please enter a valid email address.";
  }

  if (password.length < 8) {
    return "Password must be at least 8 characters.";
  }

  return null;
}

function CreateAdminPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationError = getFormError({ name, email, password });

    if (validationError) {
      setError(validationError);
      setSuccess("");
      return;
    }

    setStatus("loading");
    setError("");
    setSuccess("");

    try {
      const response = await createAdminRequest({
        name: name.trim(),
        email: email.trim(),
        password,
      });

      setSuccess(
        response?.message ||
          "Admin account created successfully.",
      );
      setName("");
      setEmail("");
      setPassword("");
      setStatus("succeeded");
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to create the admin account.",
      );
      setStatus("failed");
    }
  };

  const isLoading = status === "loading";

  return (
    <main className="grid min-h-[calc(100vh-60px)] place-items-center py-8">
      <form
        className="grid w-full max-w-[380px] gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-background)] p-7 shadow-lg"
        onSubmit={handleSubmit}
        noValidate
      >
        <h2 className="text-xl font-semibold">Create Admin Account</h2>
        <p className="text-[var(--muted-color)]">
          Only administrators can create another admin account.
        </p>

        <label className="text-sm font-medium" htmlFor="admin-name">
          Name
        </label>
        <input
          className="rounded-md border border-[var(--border-color)] bg-[var(--surface-background)] px-3 py-2 text-[var(--text-color)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          id="admin-name"
          name="name"
          type="text"
          autoComplete="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />

        <label className="text-sm font-medium" htmlFor="admin-email">
          Email
        </label>
        <input
          className="rounded-md border border-[var(--border-color)] bg-[var(--surface-background)] px-3 py-2 text-[var(--text-color)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          id="admin-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <label className="text-sm font-medium" htmlFor="admin-password">
          Password
        </label>
        <input
          className="rounded-md border border-[var(--border-color)] bg-[var(--surface-background)] px-3 py-2 text-[var(--text-color)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          id="admin-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}
        {success && <p role="status">{success}</p>}

        <button
          className="rounded-md bg-blue-600 px-4 py-2.5 font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-70"
          type="submit"
          disabled={isLoading}
        >
          {isLoading ? "Creating admin..." : "Create Admin"}
        </button>
      </form>
    </main>
  );
}

export default CreateAdminPage;
