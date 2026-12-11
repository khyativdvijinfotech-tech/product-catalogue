import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';

const objectIdPattern = /^[\da-f]{24}$/i;
const orderStatuses = [
  'pending',
  'processing',
  'shipped',
  'delivered',
  'cancelled'
];

function normalizeOrderError(error) {
  if (error instanceof ApiError) {
    return error;
  }

  if (error?.name === 'ValidationError' || error?.name === 'CastError') {
    return new ApiError(400, error.message);
  }

  return error;
}

function validateOrderId(id) {
  if (!objectIdPattern.test(id)) {
    throw new ApiError(400, 'Order id must be a valid MongoDB ObjectId.');
  }
}

function getOrderProducts(body) {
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

export async function createOrder(req, res) {
  try {
    const requestedProducts = getOrderProducts(req.body);
    const userExists = await User.exists({ _id: req.auth.userId });

    if (!userExists) {
      throw new ApiError(404, 'User account not found.');
    }

    const products = await Product.find({
      _id: { $in: requestedProducts.map((item) => item.productId) }
    }).select('title price');

    if (products.length !== requestedProducts.length) {
      throw new ApiError(404, 'One or more products were not found.');
    }

    const productsById = new Map(
      products.map((product) => [product._id.toString(), product])
    );
    let totalAmountInCents = 0;
    const orderProducts = requestedProducts.map(({ productId, quantity }) => {
      const product = productsById.get(productId);
      const unitPrice = Number(product.price.toFixed(2));
      totalAmountInCents += Math.round(unitPrice * 100) * quantity;

      return {
        product: product._id,
        title: product.title,
        quantity,
        unitPrice
      };
    });

    if (!Number.isSafeInteger(totalAmountInCents)) {
      throw new ApiError(400, 'Order total is too large.');
    }

    const order = await Order.create({
      user: req.auth.userId,
      products: orderProducts,
      totalAmount: totalAmountInCents / 100
    });

    res.status(201).json({
      status: 'success',
      data: { order: order.toJSON() }
    });
  } catch (error) {
    throw normalizeOrderError(error);
  }
}

export async function getMyOrders(req, res) {
  try {
    const orders = await Order.find({ user: req.auth.userId })
      .sort({ createdAt: -1 })
      .populate('user', 'name email');

    res.status(200).json({
      status: 'success',
      data: { orders }
    });
  } catch (error) {
    throw normalizeOrderError(error);
  }
}

export async function getOrderById(req, res) {
  try {
    validateOrderId(req.params.id);
    const order = await Order.findById(req.params.id);

    if (!order) {
      throw new ApiError(404, 'Order not found.');
    }

    if (
      req.auth.role !== 'admin' &&
      order.user.toString() !== req.auth.userId
    ) {
      throw new ApiError(404, 'Order not found.');
    }

    await order.populate('user', 'name email');

    res.status(200).json({
      status: 'success',
      data: { order: order.toJSON() }
    });
  } catch (error) {
    throw normalizeOrderError(error);
  }
}

export async function getAllOrders(_req, res) {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .populate('user', 'name email');

    res.status(200).json({
      status: 'success',
      data: { orders }
    });
  } catch (error) {
    throw normalizeOrderError(error);
  }
}

export async function updateOrderStatus(req, res) {
  try {
    validateOrderId(req.params.id);

    if (
      !req.body ||
      typeof req.body !== 'object' ||
      Array.isArray(req.body) ||
      Object.keys(req.body).length !== 1 ||
      typeof req.body.status !== 'string' ||
      !orderStatuses.includes(req.body.status)
    ) {
      throw new ApiError(
        400,
        `Provide only a valid status: ${orderStatuses.join(', ')}.`
      );
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    ).populate('user', 'name email');

    if (!order) {
      throw new ApiError(404, 'Order not found.');
    }

    res.status(200).json({
      status: 'success',
      data: { order: order.toJSON() }
    });
  } catch (error) {
    throw normalizeOrderError(error);
  }
}
