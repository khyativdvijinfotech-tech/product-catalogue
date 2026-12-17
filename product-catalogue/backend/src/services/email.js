import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: env.emailUser,
    pass: env.emailPass
  }
});

export async function sendPasswordResetOtp(email, otp) {
  await transporter.sendMail({
    from: env.emailUser,
    to: email,
    subject: 'Your Product Catalogue password reset OTP',
    text: `Your password reset OTP is ${otp}. It expires in 5 minutes.`,
    html: `<p>Your password reset OTP is <strong>${otp}</strong>.</p><p>It expires in 5 minutes.</p>`
  });
}

export async function sendPaymentReceipt(email, order) {
  const originalAmount = order.originalAmount ?? order.totalAmount;
  const finalAmount = order.finalAmount ?? order.amountPaid;
  const discountAmount = order.discountAmount ?? 0;
  const couponCode = order.couponCode || 'None';

  await transporter.sendMail({
    from: env.emailUser,
    to: email,
    subject: `Payment receipt for order ${order._id}`,
    text:
      `Order ID: ${order._id}\n` +
      `Original total: $${originalAmount.toFixed(2)} USD\n` +
      `Coupon code: ${couponCode}\n` +
      `Discount: -$${discountAmount.toFixed(2)} USD\n` +
      `Final amount paid: $${finalAmount.toFixed(2)} USD\n` +
      `Payment status: ${order.paymentStatus}`,
    html:
      `<p>Order ID: <strong>${order._id}</strong></p>` +
      `<p>Original total: <strong>$${originalAmount.toFixed(2)} USD</strong></p>` +
      `<p>Coupon code: <strong>${couponCode}</strong></p>` +
      `<p>Discount: <strong>-$${discountAmount.toFixed(2)} USD</strong></p>` +
      `<p>Final amount paid: <strong>$${finalAmount.toFixed(2)} USD</strong></p>` +
      `<p>Payment status: <strong>${order.paymentStatus}</strong></p>`
  });
}
