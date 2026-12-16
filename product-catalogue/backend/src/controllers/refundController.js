import stripe from '../config/stripe.js';
import Order from '../models/Order.js';
import ApiError from '../utils/ApiError.js';
import { validateOrderId } from '../validation/orderValidation.js';

function normalizeRefundError(error) {
  if (error instanceof ApiError) {
    return error;
  }

  if (error?.name === 'ValidationError' || error?.name === 'CastError') {
    return new ApiError(400, error.message);
  }

  if (error?.type?.startsWith('Stripe')) {
    return new ApiError(error.statusCode ?? 502, error.message);
  }

  return error;
}

function getRefundAmount(body, paidAmountInCents) {
  if (body === undefined) {
    return paidAmountInCents;
  }

  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    Object.keys(body).some((field) => field !== 'amount')
  ) {
    throw new ApiError(400, 'Only an optional amount field is allowed.');
  }

  if (body.amount === undefined) {
    return paidAmountInCents;
  }

  if (
    typeof body.amount !== 'number' ||
    !Number.isFinite(body.amount) ||
    body.amount <= 0
  ) {
    throw new ApiError(400, 'Refund amount must be a positive number.');
  }

  const amountInCents = Math.round(body.amount * 100);
  if (amountInCents / 100 !== body.amount) {
    throw new ApiError(400, 'Refund amount may have at most two decimal places.');
  }

  if (amountInCents > paidAmountInCents) {
    throw new ApiError(400, 'Refund amount exceeds the paid amount.');
  }

  return amountInCents;
}

function getRefundStatus(status) {
  if (status === 'succeeded') {
    return 'succeeded';
  }

  if (status === 'pending') {
    return 'pending';
  }

  if (status === 'canceled') {
    return 'canceled';
  }

  return 'failed';
}

async function getStripePaymentIntentId(order) {
  if (
    typeof order.stripePaymentIntentId === 'string' &&
    order.stripePaymentIntentId.startsWith('pi_')
  ) {
    return order.stripePaymentIntentId;
  }

  if (
    typeof order.stripeSessionId !== 'string' ||
    !order.stripeSessionId.startsWith('cs_')
  ) {
    throw new ApiError(400, 'Order has no valid Stripe Checkout Session.');
  }

  const session = await stripe.checkout.sessions.retrieve(
    order.stripeSessionId
  );
  const paymentIntentId =
    typeof session.payment_intent === 'string'
      ? session.payment_intent
      : session.payment_intent?.id;

  if (
    typeof paymentIntentId !== 'string' ||
    !paymentIntentId.startsWith('pi_')
  ) {
    throw new ApiError(
      400,
      'Stripe Checkout Session has no valid Payment Intent.'
    );
  }

  await Order.updateOne(
    { _id: order._id },
    { $set: { stripePaymentIntentId: paymentIntentId } }
  );

  return paymentIntentId;
}

export async function createRefund(req, res) {
  try {
    validateOrderId(req.params.orderId);

    const order = await Order.findById(req.params.orderId);
    if (!order) {
      throw new ApiError(404, 'Order not found.');
    }

    if (order.paymentStatus !== 'paid') {
      throw new ApiError(
        409,
        'Only an order with a paid payment status can be refunded.'
      );
    }

    if (order.refundStatus === 'pending' || order.refundStatus === 'succeeded') {
      throw new ApiError(409, 'A refund is already in progress or completed.');
    }

    const stripePaymentIntentId = await getStripePaymentIntentId(order);

    const paidAmountInCents = Math.round(
      Number(order.amountPaid ?? order.totalAmount) * 100
    );
    if (!Number.isSafeInteger(paidAmountInCents) || paidAmountInCents < 1) {
      throw new ApiError(400, 'Order has an invalid paid amount.');
    }

    const refundAmountInCents = getRefundAmount(
      req.body,
      paidAmountInCents
    );
    const isFullRefund = refundAmountInCents === paidAmountInCents;

    const pendingOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        paymentStatus: 'paid',
        refundStatus: { $nin: ['pending', 'succeeded'] },
        refundId: { $exists: false }
      },
      {
        $set: {
          refundStatus: 'pending',
          refundDate: new Date()
        }
      },
      {
        returnDocument: 'after',
        runValidators: true
      }
    );

    if (!pendingOrder) {
      throw new ApiError(409, 'A refund is already in progress or completed.');
    }

    const refundParams = {
      payment_intent: stripePaymentIntentId,
      reason: 'requested_by_customer'
    };

    if (!isFullRefund) {
      refundParams.amount = refundAmountInCents;
    }

    let refund;
    try {
      refund = await stripe.refunds.create(
        refundParams,
        {
          idempotencyKey:
            `refund-${order._id.toString()}-${refundAmountInCents}`
        }
      );
    } catch (error) {
      await Order.updateOne(
        { _id: order._id, refundStatus: 'pending' },
        {
          $set: {
            refundStatus: 'failed',
            refundDate: new Date()
          }
        }
      );
      throw normalizeRefundError(error);
    }

    const refundStatus = getRefundStatus(refund.status);
    const refundedAmount = refund.amount / 100;
    const refundDate = new Date(refund.created * 1000);
    const paymentStatus =
      refundStatus === 'succeeded'
        ? isFullRefund
          ? 'refunded'
          : 'partially_refunded'
        : 'paid';

    const updatedOrder = await Order.findOneAndUpdate(
      { _id: order._id, refundStatus: 'pending' },
      {
        $set: {
          refundId: refund.id,
          refundedAmount,
          refundStatus,
          refundDate,
          paymentStatus
        }
      },
      {
        returnDocument: 'after',
        runValidators: true
      }
    );

    if (!updatedOrder) {
      throw new ApiError(409, 'Refund state changed while processing.');
    }

    res.status(201).json({
      status: 'success',
      data: {
        refund: {
          orderId: updatedOrder._id.toString(),
          refundId: updatedOrder.refundId,
          refundedAmount: updatedOrder.refundedAmount,
          refundStatus: updatedOrder.refundStatus,
          refundDate: updatedOrder.refundDate,
          paymentStatus: updatedOrder.paymentStatus
        }
      }
    });
  } catch (error) {
    throw normalizeRefundError(error);
  }
}
