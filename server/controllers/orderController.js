import Order, { ORDER_STATUSES } from '../models/Order.js'
import {
  ALLOWED_TRANSITIONS,
  CANCELLABLE_STATUSES,
  restoreStockOnce,
} from '../utils/orderHelpers.js'
import { asyncHandler } from '../middleware/errorHandler.js'
import { notifyOrderStatusChanged } from '../services/notificationService.js'

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function buildOrderFilter(query, userFilter = {}) {
  const filter = { ...userFilter }

  if (query.status && ORDER_STATUSES.includes(query.status)) {
    filter.status = query.status
  }

  if (query.search) {
    const search = String(query.search).trim().slice(0, 100)
    if (search) filter.orderNumber = { $regex: escapeRegex(search), $options: 'i' }
  }

  if (query.startDate || query.endDate) {
    filter.createdAt = {}
    if (query.startDate) filter.createdAt.$gte = new Date(query.startDate)
    if (query.endDate) {
      const end = new Date(query.endDate)
      end.setHours(23, 59, 59, 999)
      filter.createdAt.$lte = end
    }
  }

  return filter
}

/**
 * GET /api/orders (User sees own; Admin sees all)
 */
export const getOrders = asyncHandler(async (req, res) => {
  const userFilter = req.user.role === 'admin' ? {} : { user: req.user._id }
  const filter = buildOrderFilter(req.query, userFilter)

  const page = Math.max(1, parseInt(req.query.page, 10) || 1)
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10))
  const skip = (page - 1) * limit

  const [orders, totalOrders] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ])

  return res.status(200).json({
    success: true,
    orders,
    page,
    limit,
    totalOrders,
    totalPages: Math.max(1, Math.ceil(totalOrders / limit)),
  })
})

/**
 * GET /api/orders/admin/all (Admin)
 */
export const getAdminOrders = asyncHandler(async (req, res) => {
  const filter = buildOrderFilter(req.query)

  const page = Math.max(1, parseInt(req.query.page, 10) || 1)
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20))
  const skip = (page - 1) * limit

  const [orders, totalOrders] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ])

  return res.status(200).json({
    success: true,
    orders,
    page,
    limit,
    totalOrders,
    totalPages: Math.max(1, Math.ceil(totalOrders / limit)),
  })
})

/**
 * GET /api/orders/:id (Owner or Admin)
 */
export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found.' })
  }

  const isOwner = order.user.toString() === req.user._id.toString()
  if (!isOwner && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: you cannot access another user order.',
    })
  }

  return res.status(200).json({ success: true, order })
})

/**
 * PATCH /api/orders/:id/cancel (Owner or Admin)
 */
export const cancelOrder = asyncHandler(async (req, res) => {
  const reason = String(req.body?.reason || '').trim()
  if (!reason) {
    return res.status(400).json({
      success: false,
      message: 'A cancellation reason is required.',
    })
  }

  const order = await Order.findById(req.params.id)
  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found.' })
  }

  const isOwner = order.user.toString() === req.user._id.toString()
  if (!isOwner && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: you cannot cancel another user order.',
    })
  }

  if (order.status === 'Cancelled') {
    return res.status(400).json({ success: false, message: 'Order is already cancelled.' })
  }
  if (!CANCELLABLE_STATUSES.includes(order.status)) {
    return res.status(400).json({
      success: false,
      message: `Orders in "${order.status}" status cannot be cancelled.`,
    })
  }

  const nextPaymentStatus =
    order.paymentStatus === 'Paid' ? 'Refund Pending' : order.paymentStatus

  // Atomically claim stock restoration so concurrent cancel requests cannot restore stock twice
  const claimed = await Order.findOneAndUpdate(
    { _id: order._id, stockRestored: { $ne: true }, status: { $ne: 'Cancelled' } },
    {
      $set: {
        status: 'Cancelled',
        cancellationReason: reason,
        cancelledAt: new Date(),
        paymentStatus: nextPaymentStatus,
        stockRestored: true,
      },
      $push: {
        statusHistory: {
          status: 'Cancelled',
          timestamp: new Date(),
          note: reason,
        },
      },
    },
    { new: true }
  )

  if (!claimed) {
    return res.status(409).json({
      success: false,
      message: 'Order was already cancelled.',
    })
  }

  await restoreStockOnce(claimed.items)
  notifyOrderStatusChanged(claimed).catch(() => {})

  return res.status(200).json({
    success: true,
    message: 'Order cancelled and stock restored.',
    order: claimed,
  })
})

/**
 * PATCH /api/orders/:id/status (Admin)
 */
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const nextStatus = String(req.body?.status || '').trim()
  if (!ORDER_STATUSES.includes(nextStatus)) {
    return res.status(400).json({
      success: false,
      message: `Status must be one of: ${ORDER_STATUSES.join(', ')}.`,
    })
  }

  const order = await Order.findById(req.params.id)
  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found.' })
  }

  if (order.status === nextStatus) {
    return res.status(200).json({ success: true, message: 'Status unchanged.', order })
  }

  const allowed = ALLOWED_TRANSITIONS[order.status] || []
  if (!allowed.includes(nextStatus)) {
    return res.status(400).json({
      success: false,
      message: `Invalid status transition from "${order.status}" to "${nextStatus}".`,
    })
  }

  if (nextStatus === 'Cancelled') {
    req.body.reason = req.body.reason || 'Cancelled by administrator.'
    return cancelOrder(req, res)
  }

  const updated = await Order.findByIdAndUpdate(
    order._id,
    {
      $set: { status: nextStatus },
      $push: {
        statusHistory: {
          status: nextStatus,
          timestamp: new Date(),
          note: req.body.note || `Updated to ${nextStatus}.`,
        },
      },
    },
    { new: true }
  )

  notifyOrderStatusChanged(updated).catch(() => {})

  return res.status(200).json({
    success: true,
    message: `Order status updated to ${nextStatus}.`,
    order: updated,
  })
})
