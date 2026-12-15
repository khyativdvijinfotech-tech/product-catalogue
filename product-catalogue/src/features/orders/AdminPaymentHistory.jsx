import { useEffect, useState } from "react";
import { fetchPaymentHistoryByUserRequest } from "./ordersApi";

function formatDate(value) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
}

function AdminPaymentHistory() {
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadPaymentHistory = async () => {
      try {
        const response = await fetchPaymentHistoryByUserRequest();
        const loadedHistory = response?.data?.paymentHistory;

        if (!Array.isArray(loadedHistory)) {
          throw new Error(
            "The payment history response was not in the expected format.",
          );
        }

        if (isMounted) {
          setPaymentHistory(loadedHistory);
          setStatus("succeeded");
        }
      } catch (requestError) {
        if (isMounted) {
          setError(
            requestError?.response?.data?.message ||
              requestError?.message ||
              "Unable to load payment history.",
          );
          setStatus("failed");
        }
      }
    };

    loadPaymentHistory();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section
      className="admin-orders"
      aria-labelledby="payment-history-title"
    >
      <h2 id="payment-history-title">Payment history by user</h2>

      {status === "loading" && <p>Loading payment history...</p>}
      {status === "failed" && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}
      {status === "succeeded" && paymentHistory.length === 0 && (
        <p>No Stripe payments have been recorded.</p>
      )}

      {status === "succeeded" &&
        paymentHistory.map(({ user, payments }) => (
          <section
            className="mt-5 rounded-xl border border-[var(--border-color)] p-5"
            key={user.id}
          >
            <h3>{user.name}</h3>
            <p>{user.email}</p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="border-b p-3 text-left">Amount paid</th>
                    <th className="border-b p-3 text-left">Payment status</th>
                    <th className="border-b p-3 text-left">Order date</th>
                    <th className="border-b p-3 text-left">Stripe session ID</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.orderId}>
                      <td className="border-b p-3">
                        {formatCurrency(payment.amountPaid)}
                      </td>
                      <td className="border-b p-3">
                        {payment.paymentStatus}
                      </td>
                      <td className="border-b p-3">
                        {formatDate(payment.orderDate)}
                      </td>
                      <td className="border-b p-3">
                        {payment.stripeSessionId}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
    </section>
  );
}

export default AdminPaymentHistory;
