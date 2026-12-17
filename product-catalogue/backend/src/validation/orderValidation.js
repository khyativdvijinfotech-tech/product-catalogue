import ApiError from '../utils/ApiError.js';

const objectIdPattern = /^[\da-f]{24}$/i;

export function validateOrderId(id) {
  if (!objectIdPattern.test(id)) {
    throw new ApiError(400, 'Order id must be a valid MongoDB ObjectId.');
  }
}

export function getOrderProducts(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object.');
  }

  if (Object.keys(body).some((field) => field !== 'products')) {
    throw new ApiError(400, 'Only the products field is allowed.');
  }

  if (!Array.isArray(body.products) || body.products.length === 0) {
    throw new ApiError(400, 'Provide at least one product for the order.');
  }

  const seenProductIds = new Set();

  return body.products.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new ApiError(400, `Order product at index ${index} must be an object.`);
    }

    if (Object.keys(item).some((field) => !['productId', 'quantity'].includes(field))) {
      throw new ApiError(
        400,
        `Order product at index ${index} may only include productId and quantity.`
      );
    }

    if (
      typeof item.productId !== 'string' ||
      !objectIdPattern.test(item.productId)
    ) {
      throw new ApiError(
        400,
        `Order product at index ${index} must have a valid productId.`
      );
    }

    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) {
      throw new ApiError(
        400,
        `Order product at index ${index} quantity must be a positive integer.`
      );
    }

    const productId = item.productId.toLowerCase();
    if (seenProductIds.has(productId)) {
      throw new ApiError(400, 'Each product may only appear once in an order.');
    }
    seenProductIds.add(productId);

    return { productId, quantity: item.quantity };
  });
}

export function getCheckoutRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object.');
  }

  const allowedFields = ['products', 'couponCode'];
  const unknownFields = Object.keys(body).filter(
    (field) => !allowedFields.includes(field)
  );

  if (unknownFields.length > 0) {
    throw new ApiError(400, 'Only products and couponCode are allowed.');
  }

  if (
    body.couponCode !== undefined &&
    typeof body.couponCode !== 'string'
  ) {
    throw new ApiError(400, 'Coupon code must be a string.');
  }

  const couponCode =
    typeof body.couponCode === 'string'
      ? body.couponCode.trim().toUpperCase()
      : '';

  return {
    products: getOrderProducts({ products: body.products }),
    couponCode
  };
}
