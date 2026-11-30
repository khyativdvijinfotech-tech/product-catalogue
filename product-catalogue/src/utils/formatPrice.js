export function formatPrice(priceInUsd, usdToInrRate) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(priceInUsd * usdToInrRate);
}
