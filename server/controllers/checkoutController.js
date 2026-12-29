import Address from '../models/Address.js'
import Cart from '../models/Cart.js'
import Coupon from '../models/Coupon.js'
import Order from '../models/Order.js'
import { notifyOrderPlaced } from '../services/notificationService.js'
import {
  buildCheckoutSummary,
  validateShippingAddress,
  deductStockAtomically,
  restoreStockOnce,
  generateOrderNumber,
} from '../utils/orderHelpers.js'
import { asyncHandler } from '../middleware/errorHandler.js'

async function resolveShippingAddress(userId, { addressId, shippingAddress }) {
  if (addressId) {
    const saved = await Address.findById(addressId)
    if (!saved) {
      return { ok: false, status: 404, message: 'Selected shipping address not found.' }
    }
    if (saved.user.toString() !== userId.toString()) {
      return { ok: false, status: 403, message: 'Forbidden: invalid shipping address.' }
    }
    return {
      ok: true,
      address: {
        fullName: saved.fullName,
        email: saved.email,
        phone: saved.phone,
        addressLine1: saved.addressLine1,
        addressLine2: saved.addressLine2 || '',
        city: saved.city,
        state: saved.state || '',
        postalCode: saved.postalCode,
        country: saved.country || 'India',
        addressType: saved.addressType || 'Home',
      },
    }
  }

  const err = validateShippingAddress(shippingAddress)
  if (err) return { ok: false, status: 400, message: err }

  return {
    ok: true,
    address: {
      fullName: String(shippingAddress.fullName).trim(),
      email: String(shippingAddress.email).trim().toLowerCase(),
      phone: String(shippingAddress.phone).trim(),
      addressLine1: String(shippingAddress.addressLine1).trim(),
      addressLine2: String(shippingAddress.addressLine2 || '').trim(),
      city: String(shippingAddress.city).trim(),
      state: String(shippingAddress.state || '').trim(),
      postalCode: String(shippingAddress.postalCode).trim(),
      country: String(shippingAddress.country || 'India').trim(),
      addressType: shippingAddress.addressType || 'Home',
    },
  }
}

async function consumeCouponAtomically(appliedCoupon, userId) {
  if (!appliedCoupon) return { ok: true }
  const now = new Date()
  const baseFilter = {
    _id: appliedCoupon._id,
    isActive: true,
    expiryDate: { $gte: now },
    $or: [{ startDate: { $lte: now } }, { startDate: null }],
    ...(appliedCoupon.usageLimit !== null && appliedCoupon.usageLimit !== undefined
      ? { usedCount: { $lt: appliedCoupon.usageLimit } }
      : {}),
  }

  const hasUserEntry = (appliedCoupon.userUsage || []).some(
    (u) => u.user.toString() === userId.toString()
  )

  let updated
  if (hasUserEntry) {
    updated = await Coupon.findOneAndUpdate(
      {
        ...baseFilter,
        userUsage: {
          $elemMatch: {
            user: userId,
            ...(appliedCoupon.usageLimitPerUser !== null && appliedCoupon.usageLimitPerUser !== undefined
              ? { count: { $lt: appliedCoupon.usageLimitPerUser } }
              : {}),
          },
        },
      },
      { $inc: { usedCount: 1, 'userUsage.$.count': 1 } },
      { new: true }
    )
  } else {
    updated = await Coupon.findOneAndUpdate(
      { ...baseFilter, 'userUsage.user': { $ne: userId } },
      { $inc: { usedCount: 1 }, $push: { userUsage: { user: userId, count: 1 } } },
      { new: true }
    )
  }

  if (!updated) {
    return { ok: false, message: 'Coupon usage limit reached while placing your order.' }
  }
  return { ok: true }
}

/**
 * GET /api/checkout (User)
 */
export const getCheckout = asyncHandler(async (req, res) => {
  const mode = req.query.mode === 'buy_now' ? 'buy_now' : 'cart'
  const buyNowItem =
    mode === 'buy_now'
      ? {
          productId: req.query.productId,
          size: req.query.size,
          color: req.query.color,
          quantity: req.query.quantity || 1,
        }
      : null

  const [summaryRes, addresses] = await Promise.all([
    buildCheckoutSummary({
      mode,
      buyNowItem,
      userId: req.user._id,
      couponCode: req.query.couponCode,
    }),
    Address.find({ user: req.user._id }).sort({ isDefault: -1, updatedAt: -1 }),
  ])

  if (!summaryRes.ok) {
    return res.status(summaryRes.status).json({
      success: false,
      message: summaryRes.message,
      addresses,
    })
  }

  return res.status(200).json({
    success: true,
    ...summaryRes.checkout,
    addresses,
  })
})

/**
 * POST /api/checkout/validate (User)
 */
export const validateCheckout = asyncHandler(async (req, res) => {
  const mode = req.body.mode === 'buy_now' ? 'buy_now' : 'cart'
  const addrRes = await resolveShippingAddress(req.user._id, req.body)
  if (!addrRes.ok) {
    return res.status(addrRes.status).json({ success: false, message: addrRes.message })
  }

  const summaryRes = await buildCheckoutSummary({
    mode,
    buyNowItem: req.body.buyNowItem,
    userId: req.user._id,
    couponCode: req.body.couponCode,
  })

  if (!summaryRes.ok) {
    return res.status(summaryRes.status).json({ success: false, message: summaryRes.message })
  }

  return res.status(200).json({
    success: true,
    message: 'Checkout validated.',
    shippingAddress: addrRes.address,
    ...summaryRes.checkout,
  })
})

/**
 * POST /api/checkout/place-order (User) — also reused by POST /api/orders
 */
export const placeOrder = asyncHandler(async (req, res) => {
  const mode = req.body.mode === 'buy_now' ? 'buy_now' : 'cart'
  const paymentMethod = req.body.paymentMethod || 'cod'
  if (!['card', 'upi', 'cod'].includes(paymentMethod)) {
    return res.status(400).json({ success: false, message: 'Invalid payment method.' })
  }

  const idempotencyKey =
    String(req.headers['idempotency-key'] || req.body.idempotencyKey || '').trim() || null

  if (idempotencyKey) {
    const existingOrder = await Order.findOne({ user: req.user._id, idempotencyKey })
    if (existingOrder) {
      return res.status(200).json({
        success: true,
        duplicate: true,
        message: 'Order already recorded.',
        order: existingOrder,
      })
    }
  }

  const addrRes = await resolveShippingAddress(req.user._id, req.body)
  if (!addrRes.ok) {
    return res.status(addrRes.status).json({ success: false, message: addrRes.message })
  }

  const summaryRes = await buildCheckoutSummary({
    mode,
    buyNowItem: req.body.buyNowItem,
    userId: req.user._id,
    couponCode: req.body.couponCode,
  })
  if (!summaryRes.ok) {
    return res.status(summaryRes.status).json({ success: false, message: summaryRes.message })
  }

  const { checkout } = summaryRes

  // Atomically deduct stock (with compensating rollback on partial failure)
  const stockRes = await deductStockAtomically(checkout.items)
  if (!stockRes.ok) {
    return res.status(400).json({ success: false, message: stockRes.message })
  }

  // Atomically consume coupon usage only if coupon applied; rollback stock if coupon limit hit
  if (checkout.appliedCoupon) {
    const couponRes = await consumeCouponAtomically(checkout.appliedCoupon, req.user._id)
    if (!couponRes.ok) {
      await restoreStockOnce(
        checkout.items.map((i) => ({ product: i.productId, quantity: i.quantity }))
      )
      return res.status(409).json({ success: false, message: couponRes.message })
    }
  }

  const initialStatus = paymentMethod === 'cod' ? 'Confirmed' : 'Pending'
  const orderItems = checkout.items.map((i) => ({
    product: i.productId,
    name: i.product.name,
    image: i.product.image,
    size: i.size,
    color: i.color,
    quantity: i.quantity,
    unitPrice: i.unitPrice,
    regularPrice: i.regularPrice,
    discountPrice: i.discountPrice,
    itemSubtotal: i.itemSubtotal,
  }))

  let order
  try {
    order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: req.user._id,
      ...(idempotencyKey ? { idempotencyKey } : {}),
      orderType: mode,
      items: orderItems,
      shippingAddress: addrRes.address,
      subtotal: checkout.subtotal,
      productDiscount: checkout.productDiscount,
      couponCode: checkout.couponCode,
      couponDiscount: checkout.couponDiscount,
      shippingCharges: checkout.shippingCharges,
      total: checkout.finalTotal,
      paymentMethod,
      paymentStatus: 'Pending',
      status: initialStatus,
      statusHistory: [
        {
          status: initialStatus,
          timestamp: new Date(),
          note: mode === 'buy_now' ? 'Buy Now order placed.' : 'Order placed from bag.',
        },
      ],
      orderDate: new Date(),
    })
  } catch (err) {
    await restoreStockOnce(orderItems)
    throw err
  }

  // Only clear cart on normal cart checkout (never remove cart items during Buy Now)
  if (mode === 'cart') {
    await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } })
  }

  notifyOrderPlaced(order).catch(() => {})

  return res.status(201).json({
    success: true,
    message: `Order ${order.orderNumber} placed successfully.`,
    order,
  })
})
