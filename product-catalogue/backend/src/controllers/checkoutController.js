import stripe from '../config/stripe.js';
import { env } from '../config/env.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { getOrderProducts } from '../validation/orderValidation.js';

const objectIdPattern = /^[\da-f]{24}$/i;

function normalizeCheckoutError(error) {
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

async function persistPaidCheckoutSession(session, expectedUserId) {
  const userId = session.metadata?.userId ?? session.client_reference_id;

  if (typeof userId !== 'string' || !objectIdPattern.test(userId)) {
    throw new ApiError(400, 'Stripe Checkout Session has an invalid user id.');
  }

  if (expectedUserId && userId !== expectedUserId) {
    throw new ApiError(403, 'Stripe Checkout Session belongs to another user.');
  }

  const userExists = await User.exists({ _id: userId });
  if (!userExists) {
    throw new ApiError(404, 'User account not found.');
  }

  const lineItems = await stripe.checkout.sessions
    .listLineItems(session.id, {
      expand: ['data.price.product'],
      limit: 100
    })
    .autoPagingToArray({ limit: 1000 });

  const requestedProducts = getOrderProducts({
    products: lineItems.map((lineItem) => ({
      productId: lineItem.price?.product?.metadata?.productId,
      quantity: lineItem.quantity
    }))
  });

  const products = await Product.find({
    _id: { $in: requestedProducts.map((item) => item.productId) }
  }).select('title price');

  if (products.length !== requestedProducts.length) {
    throw new ApiError(404, 'One or more purchased products were not found.');
  }

  const productsById = new Map(
    products.map((product) => [product._id.toString(), product])
  );
  const lineItemsByProductId = new Map(
    lineItems.map((lineItem) => [
      lineItem.price.product.metadata.productId.toLowerCase(),
      lineItem
    ])
  );
  const orderProducts = requestedProducts.map(({ productId, quantity }) => {
    const lineItem = lineItemsByProductId.get(productId);
    const unitAmount = lineItem.price.unit_amount;

    if (!Number.isSafeInteger(unitAmount) || unitAmount < 1) {
      throw new ApiError(400, 'A purchased product price is not valid.');
    }

    const product = productsById.get(productId);
    return {
      product: product._id,
      title: product.title,
      quantity,
      unitPrice: unitAmount / 100
    };
  });

  if (
    !Number.isSafeInteger(session.amount_total) ||
    session.amount_total < 1 ||
    typeof session.currency !== 'string'
  ) {
    throw new ApiError(400, 'Stripe Checkout Session has an invalid amount.');
  }

  const stripePaymentIntentId =
    typeof session.payment_intent === 'string'
      ? session.payment_intent
      : session.payment_intent?.id;

  if (
    typeof stripePaymentIntentId !== 'string' ||
    !stripePaymentIntentId.startsWith('pi_')
  ) {
    throw new ApiError(
      400,
      'Stripe Checkout Session has an invalid payment intent id.'
    );
  }

  const orderData = {
    user: userId,
    products: orderProducts,
    totalAmount: session.amount_total / 100,
    status: 'pending',
    stripeSessionId: session.id,
    paymentStatus: 'paid',
    amountPaid: session.amount_total / 100,
    currency: session.currency
  };

  try {
    return await Order.findOneAndUpdate(
      { stripeSessionId: session.id },
      {
        $setOnInsert: orderData,
        $set: { stripePaymentIntentId }
      },
      {
        upsert: true,
        returnDocument: 'after',
        setDefaultsOnInsert: true,
        runValidators: true
      }
    );
  } catch (error) {
    if (error?.code === 11000) {
      const existingOrder = await Order.findOne({
        stripeSessionId: session.id
      });

      if (existingOrder) {
        return existingOrder;
      }
    }

    throw error;
  }
}

export async function createCheckoutSession(req, res) {
  try {
    const requestedProducts = getOrderProducts(req.body);
    const products = await Product.find({
      _id: { $in: requestedProducts.map((item) => item.productId) }
    }).select('title price');

    if (products.length !== requestedProducts.length) {
      throw new ApiError(404, 'One or more products were not found.');
    }

    const productsById = new Map(
      products.map((product) => [product._id.toString(), product])
    );
    const lineItems = requestedProducts.map(({ productId, quantity }) => {
      const product = productsById.get(productId);
      const unitAmount = Math.round(Number(product.price.toFixed(2)) * 100);

      if (!Number.isSafeInteger(unitAmount) || unitAmount < 1) {
        throw new ApiError(400, 'A product price is not valid for checkout.');
      }

      return {
        quantity,
        price_data: {
          currency: 'usd',
          unit_amount: unitAmount,
          product_data: {
            name: product.title,
            metadata: {
              productId
            }
          }
        }
      };
    });

    const clientOrigin = env.clientOrigins[0].replace(/\/+$/, '');
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: lineItems,
      success_url:
        `${clientOrigin}/#checkout-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientOrigin}/#checkout-cancel`,
      client_reference_id: req.auth.userId,
      metadata: {
        userId: req.auth.userId
      }
    });

    if (!session.url) {
      throw new ApiError(502, 'Stripe did not return a Checkout Session URL.');
    }

    res.status(201).json({
      status: 'success',
      data: {
        sessionUrl: session.url
      }
    });
  } catch (error) {
    throw normalizeCheckoutError(error);
  }
}

export async function handleCheckoutWebhook(req, res) {
  try {
    if (!env.stripeWebhookSecret) {
      throw new ApiError(
        503,
        'Stripe webhook validation is unavailable without STRIPE_WEBHOOK_SECRET.'
      );
    }

    const signature = req.get('stripe-signature');

    if (!signature) {
      throw new ApiError(400, 'Stripe signature header is required.');
    }

    let event;
    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        signature,
        env.stripeWebhookSecret
      );
    } catch {
      throw new ApiError(400, 'Invalid Stripe webhook signature.');
    }

    if (event.type !== 'checkout.session.completed') {
      res.status(200).json({ received: true });
      return;
    }

    const session = event.data.object;
    if (session.payment_status !== 'paid') {
      res.status(200).json({ received: true });
      return;
    }

    await persistPaidCheckoutSession(session);
    res.status(200).json({ received: true });
  } catch (error) {
    throw normalizeCheckoutError(error);
  }
}

export async function completeCheckoutSession(req, res) {
  try {
    const sessionId = req.params.sessionId;

    if (
      typeof sessionId !== 'string' ||
      !/^cs_(?:test|live)_/.test(sessionId)
    ) {
      throw new ApiError(400, 'A valid Stripe Checkout Session id is required.');
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== 'paid') {
      throw new ApiError(409, 'Stripe payment has not completed.');
    }

    const order = await persistPaidCheckoutSession(session, req.auth.userId);

    res.status(200).json({
      status: 'success',
      data: { order: order.toJSON() }
    });
  } catch (error) {
    throw normalizeCheckoutError(error);
  }
}
