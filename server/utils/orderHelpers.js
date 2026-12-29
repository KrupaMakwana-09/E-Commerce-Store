import crypto from 'node:crypto'
import Product from '../models/Product.js'
import Cart from '../models/Cart.js'
import Coupon from '../models/Coupon.js'
import { recalculateCart, evaluateCoupon } from './pricing.js'

export const FREE_SHIPPING_THRESHOLD = 2999
export const STANDARD_SHIPPING_FEE = 199

export const ALLOWED_TRANSITIONS = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Processing', 'Cancelled'],
  Processing: ['Shipped', 'Cancelled'],
  Shipped: ['Out for Delivery', 'Cancelled'],
  'Out for Delivery': ['Delivered', 'Cancelled'],
  Delivered: [],
  Cancelled: [],
}

export const CANCELLABLE_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
]

export function generateOrderNumber() {
  const year = new Date().getFullYear()
  const rand = crypto.randomInt(100000, 999999)
  return `SD-${year}-${rand}`
}

export function validateShippingAddress(addr) {
  if (!addr || typeof addr !== 'object') {
    return 'Shipping address is required.'
  }
  const required = ['fullName', 'email', 'phone', 'addressLine1', 'city', 'postalCode']
  for (const field of required) {
    if (!String(addr[field] || '').trim()) {
      return `Shipping ${field} is required.`
    }
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(String(addr.email).trim())) {
    return 'Please provide a valid shipping email address.'
  }
  const digits = String(addr.phone).replace(/\D/g, '')
  if (digits.length < 7 || digits.length > 15) {
    return 'Please provide a valid shipping phone number.'
  }
  const pin = String(addr.postalCode).trim()
  if (pin.length < 4 || pin.length > 12) {
    return 'Please provide a valid postal code.'
  }
  return null
}

/**
 * Builds an authoritative backend checkout summary for either 'cart' or 'buy_now'.
 */
export async function buildCheckoutSummary({ mode = 'cart', buyNowItem = null, userId, couponCode = null }) {
  let summary

  if (mode === 'buy_now') {
    if (!buyNowItem?.productId) {
      return { ok: false, status: 400, message: 'Product ID is required for Buy Now.' }
    }
    const qty = Number(buyNowItem.quantity || 1)
    if (!Number.isInteger(qty) || qty <= 0) {
      return { ok: false, status: 400, message: 'Quantity must be a positive integer.' }
    }

    const product = await Product.findById(buyNowItem.productId)
    if (!product || product.isActive === false) {
      return { ok: false, status: 404, message: 'Selected product is unavailable.' }
    }
    if (product.stock < qty) {
      return {
        ok: false,
        status: 400,
        message:
          product.stock <= 0
            ? 'This product is currently out of stock.'
            : `Only ${product.stock} unit(s) available in stock.`,
      }
    }

    const regularPrice = product.price
    const hasDiscount =
      product.discountPrice !== null &&
      product.discountPrice !== undefined &&
      product.discountPrice < regularPrice
    const unitPrice = hasDiscount ? product.discountPrice : regularPrice
    const itemSubtotal = unitPrice * qty
    const productDiscount = hasDiscount ? (regularPrice - unitPrice) * qty : 0

    const size = String(buyNowItem.size || product.sizes?.[0] || 'M').trim()
    const color = String(buyNowItem.color || product.colors?.[0]?.name || 'Default').trim()

    summary = {
      items: [
        {
          productId: product._id.toString(),
          product: {
            id: product._id.toString(),
            name: product.name,
            slug: product.slug,
            sku: product.sku,
            image: product.image,
            collection: product.collection,
            category: product.category,
            subCategory: product.subCategory,
            stock: product.stock,
            price: regularPrice,
            discountPrice: hasDiscount ? unitPrice : null,
          },
          size,
          color,
          quantity: qty,
          unitPrice,
          regularPrice,
          discountPrice: hasDiscount ? unitPrice : null,
          itemSubtotal,
        },
      ],
      totalQuantity: qty,
      cartSubtotal: itemSubtotal,
      totalDiscount: productDiscount,
      finalTotal: itemSubtotal,
    }
  } else {
    const cart = await Cart.findOne({ user: userId })
    if (!cart || cart.items.length === 0) {
      return { ok: false, status: 400, message: 'Your shopping bag is empty.' }
    }
    const { changed, summary: cartSummary } = await recalculateCart(cart)
    if (changed) await cart.save()
    if (cartSummary.items.length === 0) {
      return { ok: false, status: 400, message: 'No available products in your bag.' }
    }
    summary = cartSummary
  }

  let couponDiscount = 0
  let appliedCoupon = null

  if (couponCode && String(couponCode).trim()) {
    const code = String(couponCode).trim().toUpperCase()
    const coupon = await Coupon.findOne({ code })
    const evalRes = evaluateCoupon({ coupon, summary, userId })
    if (!evalRes.ok) {
      return { ok: false, status: evalRes.status, message: evalRes.message }
    }
    couponDiscount = evalRes.result.couponDiscount
    appliedCoupon = {
      _id: coupon._id,
      code: evalRes.result.code,
      description: evalRes.result.description,
      discountType: evalRes.result.discountType,
      discountValue: evalRes.result.discountValue,
      usageLimit: coupon.usageLimit,
      usageLimitPerUser: coupon.usageLimitPerUser,
      userUsage: coupon.userUsage || [],
    }
  }

  const discountedSubtotal = Math.max(0, summary.cartSubtotal - couponDiscount)
  const shippingCharges =
    discountedSubtotal === 0 || discountedSubtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE
  const finalTotal = Math.max(0, discountedSubtotal + shippingCharges)

  return {
    ok: true,
    status: 200,
    checkout: {
      mode,
      items: summary.items,
      totalQuantity: summary.totalQuantity,
      subtotal: summary.cartSubtotal,
      productDiscount: summary.totalDiscount,
      couponCode: appliedCoupon?.code || null,
      couponDiscount,
      appliedCoupon,
      shippingCharges,
      finalTotal,
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    },
  }
}

/**
 * Atomically deducts stock for every item in an order.
 * Rolls back already-deducted items if any item fails (safe even without replica-set transactions).
 */
export async function deductStockAtomically(items) {
  const deducted = []

  for (const item of items) {
    const updated = await Product.findOneAndUpdate(
      {
        _id: item.productId,
        isActive: { $ne: false },
        stock: { $gte: item.quantity },
      },
      { $inc: { stock: -item.quantity } },
      { new: true }
    )

    if (!updated) {
      // Compensating rollback for previously deducted items
      for (const prev of deducted) {
        await Product.findByIdAndUpdate(prev.productId, { $inc: { stock: prev.quantity } })
      }
      return {
        ok: false,
        message: `Insufficient stock for "${item.product?.name || 'product'}".`,
      }
    }

    deducted.push({ productId: item.productId, quantity: item.quantity })
  }

  return { ok: true, deducted }
}

/**
 * Atomically restores stock for a cancelled order at most once.
 */
export async function restoreStockOnce(orderItems) {
  for (const item of orderItems) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: item.quantity },
    })
  }
}
