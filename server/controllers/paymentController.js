import Order from '../models/Order.js'
import Payment from '../models/Payment.js'
import {
  getRazorpayClient,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from '../utils/razorpay.js'
import { asyncHandler } from '../middleware/errorHandler.js'
import {
  notifyPaymentVerified,
  notifyPaymentFailed,
  notifyRefundUpdate,
} from '../services/notificationService.js'

/**
 * POST /api/payments/create-order (User)
 * Creates (or reuses an active unpaid) Razorpay order using DB order total.
 */
export const createRazorpayOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.body
  if (!orderId) {
    return res.status(400).json({ success: false, message: 'Order ID is required.' })
  }

  const order = await Order.findById(orderId)
  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found.' })
  }

  if (order.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Forbidden: invalid order.' })
  }

  if (order.status === 'Cancelled') {
    return res.status(400).json({ success: false, message: 'Cannot pay for a cancelled order.' })
  }

  if (order.paymentStatus === 'Paid') {
    return res.status(400).json({ success: false, message: 'Order is already paid.' })
  }

  if (order.paymentMethod === 'cod') {
    return res.status(400).json({
      success: false,
      message: 'Cash on Delivery orders do not require online payment.',
    })
  }

  const amountPaise = Math.round(order.total * 100)
  if (amountPaise <= 0) {
    return res.status(400).json({ success: false, message: 'Order total must be greater than zero.' })
  }

  // Reuse an existing Created/Pending Razorpay order for the same amount to avoid duplicates
  const existing = await Payment.findOne({
    order: order._id,
    status: { $in: ['Created', 'Pending'] },
    amountPaise,
  })
  if (existing) {
    return res.status(200).json({
      success: true,
      reused: true,
      keyId: process.env.RAZORPAY_KEY_ID || '',
      razorpayOrderId: existing.razorpayOrderId,
      amount: existing.amount,
      amountPaise: existing.amountPaise,
      currency: existing.currency,
      orderId: order._id.toString(),
      orderNumber: order.orderNumber,
    })
  }

  const client = getRazorpayClient()
  const rzpOrder = await client.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt: order.orderNumber,
    notes: {
      orderId: order._id.toString(),
      userId: req.user._id.toString(),
    },
  })

  const payment = await Payment.create({
    user: req.user._id,
    order: order._id,
    razorpayOrderId: rzpOrder.id,
    amount: order.total,
    amountPaise,
    currency: 'INR',
    status: 'Created',
  })

  return res.status(201).json({
    success: true,
    keyId: process.env.RAZORPAY_KEY_ID || '',
    razorpayOrderId: payment.razorpayOrderId,
    amount: payment.amount,
    amountPaise: payment.amountPaise,
    currency: payment.currency,
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
  })
})

/**
 * POST /api/payments/verify (User)
 * Verifies Razorpay HMAC SHA256 signature, amount, currency, and ownership.
 */
export const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({
      success: false,
      message: 'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.',
    })
  }

  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id })
  if (!payment) {
    return res.status(404).json({ success: false, message: 'Payment order not found.' })
  }

  if (payment.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Forbidden: payment does not belong to you.' })
  }

  if (orderId && payment.order.toString() !== String(orderId)) {
    return res.status(400).json({ success: false, message: 'Payment does not match the specified order.' })
  }

  // Idempotent return if this exact payment was already verified
  if (payment.status === 'Paid') {
    if (payment.razorpayPaymentId === razorpay_payment_id) {
      const order = await Order.findById(payment.order)
      return res.status(200).json({
        success: true,
        alreadyVerified: true,
        message: 'Payment already verified.',
        payment,
        order,
      })
    }
    return res.status(409).json({
      success: false,
      message: 'Order has already been paid with another transaction.',
    })
  }

  const isSignatureValid = verifyPaymentSignature({
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
  })

  if (!isSignatureValid) {
    return res.status(400).json({
      success: false,
      message: 'Invalid payment signature. Verification failed.',
    })
  }

  const order = await Order.findById(payment.order)
  if (!order) {
    return res.status(404).json({ success: false, message: 'Associated order not found.' })
  }

  // Fetch authoritative payment details from Razorpay when SDK fetch is available
  let fetchedMethod = order.paymentMethod
  try {
    const client = getRazorpayClient()
    if (client?.payments?.fetch) {
      const rzpPayment = await client.payments.fetch(razorpay_payment_id)
      if (rzpPayment) {
        if (
          rzpPayment.amount !== undefined &&
          Number(rzpPayment.amount) !== payment.amountPaise
        ) {
          return res.status(400).json({
            success: false,
            message: 'Payment amount mismatch detected.',
          })
        }
        if (rzpPayment.currency && rzpPayment.currency.toUpperCase() !== payment.currency) {
          return res.status(400).json({
            success: false,
            message: 'Payment currency mismatch detected.',
          })
        }
        if (rzpPayment.method) fetchedMethod = rzpPayment.method
      }
    }
  } catch (err) {
    if (err.statusCode === 500) throw err
  }

  const now = new Date()
  const updatedPayment = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $ne: 'Paid' } },
    {
      $set: {
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
        paymentMethod: fetchedMethod,
        status: 'Paid',
        failureReason: '',
        verifiedAt: now,
      },
    },
    { new: true }
  )

  if (!updatedPayment) {
    const current = await Payment.findById(payment._id)
    return res.status(200).json({
      success: true,
      alreadyVerified: true,
      message: 'Payment already verified.',
      payment: current,
      order,
    })
  }

  const nextStatus = order.status === 'Pending' ? 'Confirmed' : order.status
  const updatedOrder = await Order.findByIdAndUpdate(
    order._id,
    {
      $set: {
        paymentStatus: 'Paid',
        status: nextStatus,
      },
      ...(order.status === 'Pending'
        ? {
            $push: {
              statusHistory: {
                status: 'Confirmed',
                timestamp: now,
                note: `Payment verified (${razorpay_payment_id}).`,
              },
            },
          }
        : {}),
    },
    { new: true }
  )

  notifyPaymentVerified(updatedOrder, updatedPayment).catch(() => {})

  return res.status(200).json({
    success: true,
    message: 'Payment verified successfully.',
    payment: updatedPayment,
    order: updatedOrder,
  })
})

/**
 * POST /api/payments/failure (User)
 */
export const recordPaymentFailure = asyncHandler(async (req, res) => {
  const { razorpay_order_id, orderId, reason = 'Payment failed or cancelled by user.' } = req.body

  const query = razorpay_order_id
    ? { razorpayOrderId: razorpay_order_id }
    : orderId
    ? { order: orderId }
    : null

  if (!query) {
    return res.status(400).json({
      success: false,
      message: 'razorpay_order_id or orderId is required.',
    })
  }

  const payment = await Payment.findOne(query)
  if (!payment) {
    return res.status(404).json({ success: false, message: 'Payment record not found.' })
  }

  if (payment.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Forbidden.' })
  }

  if (payment.status === 'Paid') {
    return res.status(400).json({
      success: false,
      message: 'Cannot mark a verified paid transaction as failed.',
    })
  }

  const updatedPayment = await Payment.findByIdAndUpdate(
    payment._id,
    {
      $set: {
        status: 'Failed',
        failureReason: String(reason).slice(0, 300),
      },
    },
    { new: true }
  )

  const failedOrder = await Order.findOneAndUpdate(
    { _id: payment.order, paymentStatus: { $ne: 'Paid' } },
    { $set: { paymentStatus: 'Failed' } },
    { new: true }
  )
  if (failedOrder) {
    notifyPaymentFailed(failedOrder, reason, updatedPayment).catch(() => {})
  }

  return res.status(200).json({
    success: true,
    message: 'Payment failure recorded. You can retry payment anytime.',
    payment: updatedPayment,
  })
})

/**
 * GET /api/payments/:orderId (Owner/Admin)
 */
export const getPaymentsByOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.orderId)
  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found.' })
  }

  const isOwner = order.user.toString() === req.user._id.toString()
  if (!isOwner && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Forbidden.' })
  }

  const payments = await Payment.find({ order: order._id }).sort({ createdAt: -1 })
  return res.status(200).json({ success: true, payments })
})

/**
 * POST /api/payments/webhook (Razorpay signed webhook)
 */
export const handleWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature']
  const rawBody = req.rawBody

  if (!verifyWebhookSignature({ rawBody, signature })) {
    return res.status(401).json({ success: false, message: 'Invalid webhook signature.' })
  }

  const event = req.body?.event
  const payload = req.body?.payload || {}
  const payEntity = payload.payment?.entity
  const orderEntity = payload.order?.entity
  const refundEntity = payload.refund?.entity

  const rzpOrderId = payEntity?.order_id || orderEntity?.id
  const rzpPaymentId = payEntity?.id || refundEntity?.payment_id

  const payment = rzpOrderId
    ? await Payment.findOne({ razorpayOrderId: rzpOrderId })
    : rzpPaymentId
    ? await Payment.findOne({ razorpayPaymentId: rzpPaymentId })
    : null

  if (!payment) {
    return res.status(200).json({ received: true, ignored: true })
  }

  const eventKey =
    String(req.headers['x-razorpay-event-id'] || '').trim() ||
    `${event}:${payEntity?.id || orderEntity?.id || refundEntity?.id || 'unknown'}`

  if ((payment.processedWebhookEvents || []).includes(eventKey)) {
    return res.status(200).json({ received: true, duplicate: true })
  }

  if (event === 'payment.captured' || event === 'order.paid') {
    if (payment.status !== 'Paid') {
      await Payment.findByIdAndUpdate(payment._id, {
        $set: {
          status: 'Paid',
          ...(payEntity?.id ? { razorpayPaymentId: payEntity.id } : {}),
          ...(payEntity?.method ? { paymentMethod: payEntity.method } : {}),
          verifiedAt: new Date(),
        },
        $push: { processedWebhookEvents: eventKey },
      })
      const paidOrder = await Order.findOneAndUpdate(
        { _id: payment.order, paymentStatus: { $ne: 'Paid' } },
        { $set: { paymentStatus: 'Paid', status: 'Confirmed' } }
      )
      if (paidOrder) {
        notifyPaymentVerified(paidOrder, {
          ...payment.toObject?.() || payment,
          razorpayPaymentId: payEntity?.id || payment.razorpayPaymentId,
          paymentMethod: payEntity?.method || payment.paymentMethod,
        }).catch(() => {})
      }
    } else {
      await Payment.findByIdAndUpdate(payment._id, {
        $push: { processedWebhookEvents: eventKey },
      })
    }
  } else if (event === 'payment.failed') {
    if (payment.status !== 'Paid') {
      const failedPayment = await Payment.findByIdAndUpdate(payment._id, {
        $set: {
          status: 'Failed',
          failureReason: payEntity?.error_description || 'Payment failed at gateway.',
        },
        $push: { processedWebhookEvents: eventKey },
      }, { new: true })
      const failedOrder = await Order.findOneAndUpdate(
        { _id: payment.order, paymentStatus: { $ne: 'Paid' } },
        { $set: { paymentStatus: 'Failed' } },
        { new: true }
      )
      if (failedOrder) {
        notifyPaymentFailed(
          failedOrder,
          payEntity?.error_description || 'Payment failed at gateway.',
          failedPayment
        ).catch(() => {})
      }
    }
  } else if (event === 'refund.created') {
    await Payment.findByIdAndUpdate(payment._id, {
      $set: {
        status: 'Refund Pending',
        refundStatus: 'Pending',
        ...(refundEntity?.id ? { refundId: refundEntity.id } : {}),
      },
      $push: { processedWebhookEvents: eventKey },
    })
    const refundOrder = await Order.findByIdAndUpdate(payment.order, {
      $set: { paymentStatus: 'Refund Pending' },
    })
    if (refundOrder) notifyRefundUpdate(refundOrder, 'Pending').catch(() => {})
  } else if (event === 'refund.processed') {
    await Payment.findByIdAndUpdate(payment._id, {
      $set: {
        status: 'Refunded',
        refundStatus: 'Processed',
        ...(refundEntity?.id ? { refundId: refundEntity.id } : {}),
        ...(refundEntity?.amount ? { refundAmount: Math.round(refundEntity.amount / 100) } : {}),
      },
      $push: { processedWebhookEvents: eventKey },
    })
    const refOrder = await Order.findByIdAndUpdate(payment.order, {
      $set: { paymentStatus: 'Refunded' },
    })
    if (refOrder) notifyRefundUpdate(refOrder, 'Refunded').catch(() => {})
  } else if (event === 'refund.failed') {
    await Payment.findByIdAndUpdate(payment._id, {
      $set: { refundStatus: 'Failed' },
      $push: { processedWebhookEvents: eventKey },
    })
    const refundOrder = await Order.findById(payment.order)
    if (refundOrder) notifyRefundUpdate(refundOrder, 'Failed').catch(() => {})
  }

  return res.status(200).json({ received: true })
})

/**
 * POST /api/payments/:orderId/refund (Admin)
 * Initiates a Razorpay refund for a paid order; never marks Refunded until confirmed.
 */
export const initiateRefund = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.orderId)
  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found.' })
  }

  if (!['Paid', 'Refund Pending'].includes(order.paymentStatus)) {
    return res.status(400).json({
      success: false,
      message: `Cannot initiate refund for order with payment status "${order.paymentStatus}".`,
    })
  }

  const payment = await Payment.findOne({ order: order._id, status: { $in: ['Paid', 'Refund Pending'] } })
  if (!payment || !payment.razorpayPaymentId) {
    return res.status(404).json({
      success: false,
      message: 'Verified Razorpay payment not found for this order.',
    })
  }

  if (payment.refundId || payment.refundStatus === 'Processed') {
    return res.status(409).json({
      success: false,
      message: 'A refund has already been initiated or processed for this payment.',
    })
  }

  const client = getRazorpayClient()
  const refund = await client.payments.refund(payment.razorpayPaymentId, {
    amount: payment.amountPaise,
    notes: {
      orderNumber: order.orderNumber,
      reason: req.body?.reason || order.cancellationReason || 'Admin initiated refund',
    },
  })

  const isProcessed = refund.status === 'processed'
  const nextRefundStatus = isProcessed ? 'Processed' : 'Pending'
  const nextPaymentStatus = isProcessed ? 'Refunded' : 'Refund Pending'

  const updatedPayment = await Payment.findByIdAndUpdate(
    payment._id,
    {
      $set: {
        refundId: refund.id,
        refundStatus: nextRefundStatus,
        refundAmount: payment.amount,
        status: nextPaymentStatus,
      },
    },
    { new: true }
  )

  const updatedOrder = await Order.findByIdAndUpdate(
    order._id,
    { $set: { paymentStatus: nextPaymentStatus } },
    { new: true }
  )

  if (updatedOrder) {
    notifyRefundUpdate(updatedOrder, nextRefundStatus).catch(() => {})
  }

  return res.status(200).json({
    success: true,
    message: isProcessed
      ? 'Refund processed successfully.'
      : 'Refund initiated and awaiting Razorpay confirmation.',
    payment: updatedPayment,
    order: updatedOrder,
  })
})
