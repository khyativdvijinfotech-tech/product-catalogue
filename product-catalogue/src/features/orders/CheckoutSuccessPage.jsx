import { useEffect, useState } from "react";
import { completeCheckoutSessionRequest } from "./ordersApi";

function getSessionId() {
  const query = window.location.hash.split("?")[1];
  return new URLSearchParams(query).get("session_id");
}

export default function CheckoutSuccessPage({ onContinueShopping }) {
  const sessionId = getSessionId();
  const [status, setStatus] = useState(
    sessionId ? "loading" : "failed",
  );
  const [error, setError] = useState(
    sessionId ? "" : "Stripe Checkout Session id is missing.",
  );

  useEffect(() => {
    if (!sessionId) {
      return;
    }

    completeCheckoutSessionRequest(sessionId)
      .then(() => setStatus("succeeded"))
      .catch((requestError) => {
        setError(
          requestError?.response?.data?.message ||
            requestError?.message ||
            "Unable to confirm your payment.",
        );
        setStatus("failed");
      });
  }, [sessionId]);

  return (
    <section className="cart" aria-labelledby="checkout-success-title">
      <h2 id="checkout-success-title">Payment successful</h2>
      {status === "loading" && <p>Confirming your payment...</p>}
      {status === "succeeded" && (
        <p>Your payment was confirmed and your order was saved.</p>
      )}
      {status === "failed" && (
        <p role="alert">{error}</p>
      )}
      <button type="button" onClick={onContinueShopping}>
        Continue Shopping
      </button>
    </section>
  );
}
