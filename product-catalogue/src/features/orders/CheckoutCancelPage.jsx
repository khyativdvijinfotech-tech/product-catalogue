export default function CheckoutCancelPage({ onContinueShopping }) {
  return (
    <section className="cart" aria-labelledby="checkout-cancel-title">
      <h2 id="checkout-cancel-title">Checkout cancelled</h2>
      <p>Your payment was cancelled. Your cart has been kept.</p>
      <button type="button" onClick={onContinueShopping}>
        Continue Shopping
      </button>
    </section>
  );
}
