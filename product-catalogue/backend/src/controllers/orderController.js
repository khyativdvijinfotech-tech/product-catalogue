import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import {
  getOrderProducts,
  validateOrderId
} from '../validation/orderValidation.js';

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

export async function cancelMyOrder(req, res) {
  try {
    validateOrderId(req.params.id);

    const order = await Order.findOne({
      _id: req.params.id,
      user: req.auth.userId
    });

    if (!order) {
      throw new ApiError(404, 'Order not found.');
    }

    if (order.status !== 'cancelled') {
      await Order.updateOne(
        { _id: order._id, user: req.auth.userId },
        { $set: { status: 'cancelled' } }
      );
    }

    if (
      order.paymentStatus === 'paid' &&
      !['pending', 'succeeded'].includes(order.refundStatus)
    ) {
      await Order.updateOne(
        {
          _id: order._id,
          user: req.auth.userId,
          paymentStatus: 'paid',
          refundStatus: { $nin: ['pending', 'succeeded'] }
        },
        { $set: { refundStatus: 'required' } }
      );
    }

    const updatedOrder = await Order.findOne({
      _id: order._id,
      user: req.auth.userId
    });

    res.status(200).json({
      status: 'success',
      data: { order: updatedOrder.toJSON() }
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

export async function getPaymentHistoryByUser(_req, res) {
  try {
    const orders = await Order.find({
      stripeSessionId: { $exists: true, $ne: null }
    })
      .sort({ createdAt: -1 })
      .populate('user', 'name email');

    const paymentHistoryByUser = new Map();

    orders.forEach((order) => {
      if (!order.user) {
        return;
      }

      const userId = order.user._id.toString();

      if (!paymentHistoryByUser.has(userId)) {
        paymentHistoryByUser.set(userId, {
          user: {
            id: userId,
            name: order.user.name,
            email: order.user.email
          },
          payments: []
        });
      }

      paymentHistoryByUser.get(userId).payments.push({
        orderId: order._id.toString(),
        originalAmount: order.originalAmount ?? order.totalAmount,
        couponCode: order.couponCode,
        discountAmount: order.discountAmount ?? 0,
        finalAmount: order.finalAmount ?? order.amountPaid ?? order.totalAmount,
        amountPaid: order.amountPaid ?? order.totalAmount,
        currency: order.currency ?? 'usd',
        paymentStatus: order.paymentStatus,
        orderDate: order.createdAt,
        stripeSessionId: order.stripeSessionId,
        refundId: order.refundId,
        refundedAmount: order.refundedAmount,
        refundStatus: order.refundStatus,
        refundDate: order.refundDate,
        orderStatus: order.status
      });
    });

    res.status(200).json({
      status: 'success',
      data: {
        paymentHistory: Array.from(paymentHistoryByUser.values())
      }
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
