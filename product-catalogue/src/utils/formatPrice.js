export function formatPrice(priceInUsd) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(priceInUsd);
}
