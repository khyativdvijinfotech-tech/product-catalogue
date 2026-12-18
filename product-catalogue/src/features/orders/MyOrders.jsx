import { useEffect, useState } from "react";
import {
  cancelMyOrderRequest,
  fetchMyOrdersRequest,
} from "./ordersApi";
import { formatPrice } from "../../utils/formatPrice";

function formatDate(value) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [cancelActions, setCancelActions] = useState({});
  const [cancelErrors, setCancelErrors] = useState({});

  useEffect(() => {
    let isMounted = true;

    const loadOrders = async () => {
      try {
        const response = await fetchMyOrdersRequest();
        const loadedOrders = response?.data?.orders;

        if (!Array.isArray(loadedOrders)) {
          throw new Error("The orders response was not in the expected format.");
        }

        if (isMounted) {
          setOrders(loadedOrders);
          setStatus("succeeded");
        }
      } catch (requestError) {
        if (isMounted) {
          setError(
            requestError?.response?.data?.message ||
              requestError?.message ||
              "Unable to load your orders.",
          );
          setStatus("failed");
        }
      }
    };

    loadOrders();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleCancel = async (orderId) => {
    setCancelActions((current) => ({ ...current, [orderId]: "loading" }));
    setCancelErrors((current) => ({ ...current, [orderId]: "" }));

    try {
      const response = await cancelMyOrderRequest(orderId);
      const updatedOrder = response?.data?.order;

      if (!updatedOrder) {
        throw new Error("The cancellation response was not in the expected format.");
      }

      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order._id === orderId ? updatedOrder : order,
        ),
      );
      setCancelActions((current) => ({
        ...current,
        [orderId]: "succeeded",
      }));
    } catch (requestError) {
      setCancelErrors((current) => ({
        ...current,
        [orderId]:
          requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to cancel the order.",
      }));
      setCancelActions((current) => ({
        ...current,
        [orderId]: "failed",
      }));
    }
  };

  return (
    <section aria-labelledby="my-orders-title">
      <h2 id="my-orders-title">My Orders</h2>
      {status === "loading" && <p>Loading orders...</p>}
      {status === "failed" && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}
      {status === "succeeded" && orders.length === 0 && (
        <p>You have not placed any orders yet.</p>
      )}

      {status === "succeeded" && orders.length > 0 && (
        <div className="grid gap-5">
          {orders.map((order) => (
            <article
              className="rounded-xl border border-[var(--border-color)] p-5"
              key={order._id}
            >
              <h3>Order {order._id}</h3>
              <p>Placed: {formatDate(order.createdAt)}</p>
              <p>
                Status:{" "}
                {order.status === "cancelled" ? "Cancelled" : order.status}
              </p>
              <p>Total: {formatPrice(order.totalAmount)}</p>
              {order.status !== "cancelled" &&
                (order.status === "pending" ||
                  order.status === "processing") && (
                  <button
                    type="button"
                    className="mt-3"
                    disabled={cancelActions[order._id] === "loading"}
                    onClick={() => handleCancel(order._id)}
                  >
                    {cancelActions[order._id] === "loading"
                      ? "Cancelling..."
                      : "Cancel order"}
                  </button>
                )}
              {cancelActions[order._id] === "failed" && (
                <p className="login-error" role="alert">
                  {cancelErrors[order._id]}
                </p>
              )}
              {order.couponCode && (
                <div className="mt-4 border-t border-[var(--border-color)] pt-4">
                  <h4 className="font-semibold">Coupon Information</h4>
                  <p>Applied Coupon: {order.couponCode}</p>
                  <p>
                    Original Amount:{" "}
                    {formatPrice(order.originalAmount ?? order.totalAmount)}
                  </p>
                  <p>
                    Discount Amount:{" "}
                    -{formatPrice(order.discountAmount ?? 0)}
                  </p>
                  <p>
                    Final Paid Amount:{" "}
                    {formatPrice(
                      order.finalAmount ??
                        order.amountPaid ??
                        order.totalAmount,
                    )}
                  </p>
                </div>
              )}
              {[
                order.refundStatus,
                order.refundedAmount,
                order.refundDate,
                order.refundId,
              ].some(
                (value) =>
                  value !== null && value !== undefined && value !== "",
              ) && (
                <div className="mt-4 border-t border-[var(--border-color)] pt-4">
                  <h4 className="font-semibold">Refund Information</h4>
                  {order.refundStatus != null && order.refundStatus !== "" && (
                    <p>
                      Refund Status:{" "}
                      {order.refundStatus === "required"
                        ? "Refund Required"
                        : order.refundStatus}
                    </p>
                  )}
                  {order.refundedAmount != null && (
                    <p>
                      Refunded Amount:{" "}
                      {formatPrice(order.refundedAmount)}
                    </p>
                  )}
                  {order.refundDate != null && order.refundDate !== "" && (
                    <p>Refund Date: {formatDate(order.refundDate)}</p>
                  )}
                </div>
              )}
              <h4 className="mt-4 font-semibold">Products</h4>
              <ul>
                {order.products.map((item, index) => (
                  <li key={`${item.product}-${index}`}>
                    {item.title} × {item.quantity} —{" "}
                    {formatPrice(item.unitPrice * item.quantity)}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default MyOrders;
