import { useEffect, useState } from "react";
import {
  createRefundRequest,
  fetchPaymentHistoryByUserRequest,
} from "./ordersApi";
import { formatPrice } from "../../utils/formatPrice";

function formatDate(value) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function AdminPaymentHistory() {
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [refundAmounts, setRefundAmounts] = useState({});
  const [refundActions, setRefundActions] = useState({});
  const [refundErrors, setRefundErrors] = useState({});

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

  const handleRefund = async (orderId, amount) => {
    setRefundActions((current) => ({ ...current, [orderId]: "loading" }));
    setRefundErrors((current) => ({ ...current, [orderId]: "" }));

    try {
      const response = await createRefundRequest(orderId, amount);
      const refund = response?.data?.refund;

      if (!refund) {
        throw new Error("The refund response was not in the expected format.");
      }

      setPaymentHistory((currentHistory) =>
        currentHistory.map((entry) => ({
          ...entry,
          payments: entry.payments.map((payment) =>
            payment.orderId === orderId
              ? {
                  ...payment,
                  paymentStatus: refund.paymentStatus,
                  refundId: refund.refundId,
                  refundedAmount: refund.refundedAmount,
                  refundStatus: refund.refundStatus,
                  refundDate: refund.refundDate,
                }
              : payment,
          ),
        })),
      );
      setRefundActions((current) => ({
        ...current,
        [orderId]: "succeeded",
      }));
    } catch (requestError) {
      setRefundErrors((current) => ({
        ...current,
        [orderId]:
          requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to create the refund.",
      }));
      setRefundActions((current) => ({
        ...current,
        [orderId]: "failed",
      }));
    }
  };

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
                    <th className="border-b p-3 text-left">Original total</th>
                    <th className="border-b p-3 text-left">Coupon code</th>
                    <th className="border-b p-3 text-left">Discount</th>
                    <th className="border-b p-3 text-left">Final paid</th>
                    <th className="border-b p-3 text-left">Currency</th>
                    <th className="border-b p-3 text-left">Amount paid</th>
                    <th className="border-b p-3 text-left">Payment status</th>
                    <th className="border-b p-3 text-left">Order status</th>
                    <th className="border-b p-3 text-left">Order date</th>
                    <th className="border-b p-3 text-left">Stripe session ID</th>
                    <th className="border-b p-3 text-left">Refunded amount</th>
                    <th className="border-b p-3 text-left">Refund status</th>
                    <th className="border-b p-3 text-left">Refund date</th>
                    <th className="border-b p-3 text-left">Refund action</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.orderId}>
                      <td className="border-b p-3">
                        {formatPrice(payment.originalAmount)}
                      </td>
                      <td className="border-b p-3">
                        {payment.couponCode || "-"}
                      </td>
                      <td className="border-b p-3">
                        {payment.discountAmount
                          ? `-${formatPrice(payment.discountAmount)}`
                          : formatPrice(0)}
                      </td>
                      <td className="border-b p-3">
                        {formatPrice(payment.finalAmount)}
                      </td>
                      <td className="border-b p-3 uppercase">
                        {payment.currency}
                      </td>
                      <td className="border-b p-3">
                        {formatPrice(payment.amountPaid)}
                      </td>
                      <td className="border-b p-3">
                        {payment.paymentStatus}
                      </td>
                      <td className="border-b p-3">
                        {payment.orderStatus === "cancelled"
                          ? "Cancelled"
                          : payment.orderStatus || "-"}
                      </td>
                      <td className="border-b p-3">
                        {formatDate(payment.orderDate)}
                      </td>
                      <td className="border-b p-3">
                        {payment.stripeSessionId}
                      </td>
                      <td className="border-b p-3">
                        {payment.refundedAmount
                          ? formatPrice(payment.refundedAmount)
                          : "-"}
                      </td>
                      <td className="border-b p-3">
                        {payment.refundStatus === "required"
                          ? "Refund Required"
                          : payment.refundStatus || "-"}
                      </td>
                      <td className="border-b p-3">
                        {payment.refundDate
                          ? formatDate(payment.refundDate)
                          : "-"}
                      </td>
                      <td className="border-b p-3">
                        {payment.paymentStatus === "paid" &&
                        payment.refundStatus !== "pending" &&
                        payment.refundStatus !== "succeeded" ? (
                          <div className="grid gap-2">
                            <button
                              type="button"
                              disabled={
                                refundActions[payment.orderId] === "loading"
                              }
                              onClick={() =>
                                handleRefund(payment.orderId)
                              }
                            >
                              Full refund
                            </button>
                            <label>
                              Partial amount
                              <input
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={refundAmounts[payment.orderId] ?? ""}
                                onChange={(event) =>
                                  setRefundAmounts((current) => ({
                                    ...current,
                                    [payment.orderId]: event.target.value,
                                  }))
                                }
                              />
                            </label>
                            <button
                              type="button"
                              disabled={
                                refundActions[payment.orderId] === "loading" ||
                                !refundAmounts[payment.orderId]
                              }
                              onClick={() =>
                                handleRefund(
                                  payment.orderId,
                                  Number(refundAmounts[payment.orderId]),
                                )
                              }
                            >
                              Partial refund
                            </button>
                            {refundActions[payment.orderId] === "failed" && (
                              <p className="login-error" role="alert">
                                {refundErrors[payment.orderId]}
                              </p>
                            )}
                          </div>
                        ) : (
                          "-"
                        )}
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
