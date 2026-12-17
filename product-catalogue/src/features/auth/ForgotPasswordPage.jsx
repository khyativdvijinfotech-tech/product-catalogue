import { useEffect, useState } from "react";
import { getApiErrorMessage } from "../../api/apiClient";
import {
  forgotPasswordRequest,
  resetPasswordRequest,
  verifyOtpRequest,
} from "./authApi";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const otpPattern = /^\d{6}$/;

function ForgotPasswordPage({ onOpenLogin }) {
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (message !== "Password reset successfully. Redirecting to sign in...") {
      return undefined;
    }

    const redirectTimer = window.setTimeout(onOpenLogin, 1200);
    return () => window.clearTimeout(redirectTimer);
  }, [message, onOpenLogin]);

  const sendOtp = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!emailPattern.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await forgotPasswordRequest(normalizedEmail);
      setEmail(normalizedEmail);
      setStep("otp");
      setMessage(
        response?.message ??
          "If an account exists for that email, an OTP has been sent.",
      );
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          "Unable to send the OTP. Please try again.",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const verifyOtp = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!otpPattern.test(otp)) {
      setError("OTP must be a 6-digit number.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await verifyOtpRequest(email, otp);
      const token = response?.data?.resetToken;

      if (typeof token !== "string" || token === "") {
        throw new Error("The server did not return a password reset token.");
      }

      setResetToken(token);
      setOtp("");
      setStep("password");
      setMessage("OTP verified. Enter your new password.");
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          "Unable to verify the OTP. Please try again.",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      await resetPasswordRequest(password, resetToken);
      setPassword("");
      setConfirmPassword("");
      setMessage("Password reset successfully. Redirecting to sign in...");
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          "Unable to reset your password. Please try again.",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass =
    "rounded-md border border-[var(--border-color)] bg-[var(--surface-background)] px-3 py-2 text-[var(--text-color)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30";

  return (
    <main className="grid min-h-[calc(100vh-60px)] place-items-center py-8">
      <form
        className="grid w-full max-w-[380px] gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-background)] p-7 shadow-lg"
        onSubmit={
          step === "email"
            ? sendOtp
            : step === "otp"
              ? verifyOtp
              : resetPassword
        }
        noValidate
      >
        <h2 className="text-xl font-semibold">Forgot password</h2>

        {step === "email" && (
          <>
            <p className="text-[var(--muted-color)]">
              Enter your registered email to receive a one-time password.
            </p>
            <label className="text-sm font-medium" htmlFor="forgot-email">
              Email
            </label>
            <input
              className={inputClass}
              id="forgot-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </>
        )}

        {step === "otp" && (
          <>
            <p className="text-[var(--muted-color)]">
              Enter the 6-digit OTP sent to {email}.
            </p>
            <label className="text-sm font-medium" htmlFor="forgot-otp">
              OTP
            </label>
            <input
              className={inputClass}
              id="forgot-otp"
              name="otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              value={otp}
              onChange={(event) => setOtp(event.target.value)}
            />
          </>
        )}

        {step === "password" && (
          <>
            <p className="text-[var(--muted-color)]">
              Choose a new password for your account.
            </p>
            <label className="text-sm font-medium" htmlFor="forgot-password">
              New Password
            </label>
            <input
              className={inputClass}
              id="forgot-password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <label
              className="text-sm font-medium"
              htmlFor="forgot-confirm-password"
            >
              Confirm Password
            </label>
            <input
              className={inputClass}
              id="forgot-confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </>
        )}

        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}
        {message && (
          <p className="text-green-600" role="status">
            {message}
          </p>
        )}

        <button
          className="rounded-md bg-blue-600 px-4 py-2.5 font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-70"
          type="submit"
          disabled={isLoading}
        >
          {isLoading
            ? "Please wait..."
            : step === "email"
              ? "Send OTP"
              : step === "otp"
                ? "Verify OTP"
                : "Reset Password"}
        </button>

        <button
          className="text-sm text-blue-600 hover:underline"
          type="button"
          onClick={onOpenLogin}
        >
          Back to sign in
        </button>
      </form>
    </main>
  );
}

export default ForgotPasswordPage;
