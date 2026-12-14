import { useEffect, useState } from "react";
import {
  fetchAllOrdersRequest,
  fetchOrderByIdRequest,
  updateOrderStatusRequest,
} from "./ordersApi";

const orderStatuses = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

function formatDate(value) {
  if (!value) return "Unknown";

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

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [detailStatus, setDetailStatus] = useState("idle");
  const [detailError, setDetailError] = useState("");
  const [newStatus, setNewStatus] = useState("");
  const [updateStatus, setUpdateStatus] = useState("idle");
  const [updateError, setUpdateError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadOrders = async () => {
      try {
        const response = await fetchAllOrdersRequest();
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
              "Unable to load orders.",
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

  const openOrderDetails = async (orderId) => {
    setDetailStatus("loading");
    setDetailError("");

    try {
      const response = await fetchOrderByIdRequest(orderId);
      const order = response?.data?.order;

      if (!order) {
        throw new Error("The order response was not in the expected format.");
      }

      setSelectedOrder(order);
      setNewStatus(order.status);
      setDetailStatus("succeeded");
    } catch (requestError) {
      setSelectedOrder(null);
      setDetailError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to load order details.",
      );
      setDetailStatus("failed");
    }
  };

  const closeOrderDetails = () => {
    setSelectedOrder(null);
    setDetailStatus("idle");
    setDetailError("");
    setUpdateStatus("idle");
    setUpdateError("");
  };

  const saveOrderStatus = async () => {
    if (!selectedOrder || !newStatus) return;

    setUpdateStatus("loading");
    setUpdateError("");

    try {
      const response = await updateOrderStatusRequest(
        selectedOrder._id,
        newStatus,
      );
      const updatedOrder = response?.data?.order;

      if (!updatedOrder) {
        throw new Error("The status response was not in the expected format.");
      }

      setSelectedOrder(updatedOrder);
      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order._id === updatedOrder._id ? updatedOrder : order,
        ),
      );
      setUpdateStatus("succeeded");
    } catch (requestError) {
      setUpdateError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to update order status.",
      );
      setUpdateStatus("failed");
    }
  };

  return (
    <section className="admin-orders" aria-labelledby="admin-orders-title">
      <h2 id="admin-orders-title">All orders</h2>

      {status === "loading" && <p>Loading orders...</p>}
      {status === "failed" && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}
      {status === "succeeded" && orders.length === 0 && (
        <p>No orders have been placed.</p>
      )}

      {status === "succeeded" && orders.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="border-b p-3 text-left">Order</th>
                <th className="border-b p-3 text-left">Customer</th>
                <th className="border-b p-3 text-left">Date</th>
                <th className="border-b p-3 text-left">Total</th>
                <th className="border-b p-3 text-left">Status</th>
                <th className="border-b p-3 text-left">Details</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id}>
                  <td className="border-b p-3">{order._id}</td>
                  <td className="border-b p-3">
                    {order.user?.name || "Unknown"}
                    <br />
                    <span className="text-sm">{order.user?.email || ""}</span>
                  </td>
                  <td className="border-b p-3">{formatDate(order.createdAt)}</td>
                  <td className="border-b p-3">
                    {formatCurrency(order.totalAmount)}
                  </td>
                  <td className="border-b p-3">{order.status}</td>
                  <td className="border-b p-3">
                    <button
                      type="button"
                      onClick={() => openOrderDetails(order._id)}
                    >
                      Open details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {detailStatus === "loading" && <p>Loading order details...</p>}
      {detailStatus === "failed" && (
        <p className="login-error" role="alert">
          {detailError}
        </p>
      )}

      {selectedOrder && (
        <section
          className="mt-6 rounded-xl border border-[var(--border-color)] p-5"
          aria-labelledby="order-details-title"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 id="order-details-title">Order details</h3>
            <button type="button" onClick={closeOrderDetails}>
              Close
            </button>
          </div>

          <dl className="grid gap-2">
            <div>
              <dt className="font-semibold">Order ID</dt>
              <dd>{selectedOrder._id}</dd>
            </div>
            <div>
              <dt className="font-semibold">Customer name</dt>
              <dd>{selectedOrder.user?.name || "Unknown"}</dd>
            </div>
            <div>
              <dt className="font-semibold">Customer email</dt>
              <dd>{selectedOrder.user?.email || "Unknown"}</dd>
            </div>
            <div>
              <dt className="font-semibold">Order date</dt>
              <dd>{formatDate(selectedOrder.createdAt)}</dd>
            </div>
            <div>
              <dt className="font-semibold">Order status</dt>
              <dd>{selectedOrder.status}</dd>
            </div>
            <div>
              <dt className="font-semibold">Total</dt>
              <dd>{formatCurrency(selectedOrder.totalAmount)}</dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <label htmlFor="order-status">Update status</label>
            <select
              id="order-status"
              value={newStatus}
              onChange={(event) => setNewStatus(event.target.value)}
            >
              {orderStatuses.map((statusOption) => (
                <option key={statusOption} value={statusOption}>
                  {statusOption}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={updateStatus === "loading"}
              onClick={saveOrderStatus}
            >
              {updateStatus === "loading" ? "Updating..." : "Update status"}
            </button>
          </div>
          {updateStatus === "failed" && (
            <p className="login-error" role="alert">
              {updateError}
            </p>
          )}
          {updateStatus === "succeeded" && (
            <p role="status">Order status updated.</p>
          )}

          <h4 className="mt-5 font-semibold">Ordered products</h4>
          <ul className="grid gap-3">
            {selectedOrder.products.map((item, index) => (
              <li
                className="rounded-md border border-[var(--border-color)] p-3"
                key={`${item.product}-${index}`}
              >
                <p className="font-semibold">{item.title}</p>
                <p>Quantity: {item.quantity}</p>
                <p>Unit price: {formatCurrency(item.unitPrice)}</p>
                <p>
                  Line total:{" "}
                  {formatCurrency(item.unitPrice * item.quantity)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}

export default AdminOrders;
