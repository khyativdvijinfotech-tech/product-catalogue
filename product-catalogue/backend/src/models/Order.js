import mongoose from 'mongoose';

const orderProductSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0.01
    }
  },
  {
    _id: false,
    id: false
  }
);

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    products: {
      type: [orderProductSchema],
      required: true,
      validate: {
        validator: (products) => products.length > 0,
        message: 'An order must contain at least one product.'
      }
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0.01
    },
    originalAmount: {
      type: Number,
      min: 0.01
    },
    couponCode: {
      type: String,
      trim: true,
      uppercase: true
    },
    discountAmount: {
      type: Number,
      min: 0,
      default: 0
    },
    finalAmount: {
      type: Number,
      min: 0.01
    },
    stripeSessionId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true
    },
    stripePaymentIntentId: {
      type: String,
      trim: true,
      sparse: true
    },
    paymentStatus: {
      type: String,
      enum: [
        'pending',
        'paid',
        'failed',
        'partially_refunded',
        'refunded'
      ],
      default: 'pending'
    },
    amountPaid: {
      type: Number,
      min: 0.01
    },
    currency: {
      type: String,
      trim: true,
      lowercase: true
    },
    refundId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true
    },
    refundedAmount: {
      type: Number,
      min: 0.01
    },
    refundStatus: {
      type: String,
      enum: ['required', 'pending', 'succeeded', 'failed', 'canceled']
    },
    refundDate: {
      type: Date
    },
    receiptEmailStatus: {
      type: String,
      enum: ['pending', 'sending', 'sent', 'failed'],
      default: 'pending'
    },
    receiptEmailSentAt: {
      type: Date
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'pending'
    }
  },
  {
    timestamps: true,
    id: false
  }
);

orderSchema.set('toJSON', {
  transform(_document, returnedObject) {
    delete returnedObject.__v;
    return returnedObject;
  }
});

const Order = mongoose.model('Order', orderSchema);

export default Order;
