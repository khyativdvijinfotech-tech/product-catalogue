import apiClient, { API_ENDPOINTS } from "../../api/apiClient";

export function getProductImages(product) {
  if (Array.isArray(product?.images) && product.images.length > 0) {
    return product.images;
  }

  if (typeof product?.product_image === "string" && product.product_image) {
    return [product.product_image];
  }

  if (typeof product?.thumbnail === "string" && product.thumbnail) {
    return [product.thumbnail];
  }

  return [];
}

export function getProductImageVisibility(product) {
  const images = getProductImages(product);

  if (
    Array.isArray(product?.image_visibility) &&
    product.image_visibility.length === images.length &&
    product.image_visibility.every(
      (visible) => typeof visible === "boolean",
    )
  ) {
    return product.image_visibility;
  }

  return images.map(() => true);
}

export function getVisibleProductImages(product) {
  const images = getProductImages(product);
  const visibility = getProductImageVisibility(product);

  return images.filter((_image, index) => visibility[index]);
}

export function getProductThumbnail(product) {
  const visibleImages = getVisibleProductImages(product);

  if (
    typeof product?.thumbnail === "string" &&
    visibleImages.includes(product.thumbnail)
  ) {
    return product.thumbnail;
  }

  return visibleImages[0] ?? "";
}

export async function getProducts(params = {}) {
  const response = await apiClient.get(API_ENDPOINTS.products, { params });
  return response.data;
}

export async function getProductById(id) {
  const response = await apiClient.get(
    `${API_ENDPOINTS.products}/${encodeURIComponent(id)}`,
  );
  return response.data.data.product;
}

export async function createProduct(product) {
  const response = await apiClient.post(API_ENDPOINTS.products, product);
  return response.data.data.product;
}

export async function updateProduct(id, product) {
  const response = await apiClient.put(
    `${API_ENDPOINTS.products}/${encodeURIComponent(id)}`,
    product,
  );
  return response.data.data.product;
}

export async function deleteProduct(id) {
  const response = await apiClient.delete(
    `${API_ENDPOINTS.products}/${encodeURIComponent(id)}`,
  );
  return response.data.data.product;
}
