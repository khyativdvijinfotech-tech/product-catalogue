import { useEffect, useState } from "react";
import { fetchMyOrdersRequest } from "./ordersApi";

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

function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");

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
              <p>Status: {order.status}</p>
              <p>Total: {formatCurrency(order.totalAmount)}</p>
              <h4 className="mt-4 font-semibold">Products</h4>
              <ul>
                {order.products.map((item, index) => (
                  <li key={`${item.product}-${index}`}>
                    {item.title} × {item.quantity} —{" "}
                    {formatCurrency(item.unitPrice * item.quantity)}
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
