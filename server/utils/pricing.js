import Product from '../models/Product.js'

/**
 * Revalidates every cart item against live Product records in MongoDB:
 * - Removes deleted, inactive, or out-of-stock products
 * - Clamps quantity to available stock
 * - Recomputes unit prices, item subtotals, product discounts, and cart totals
 */
export async function recalculateCart(cartDoc) {
  const productIds = cartDoc.items.map((i) => i.product)
  const products = productIds.length
    ? await Product.find({ _id: { $in: productIds } })
    : []

  const productMap = new Map(products.map((p) => [p._id.toString(), p]))
  const updatedItems = []
  const formattedItems = []
  let changed = false

  let totalQuantity = 0
  let cartSubtotal = 0
  let totalDiscount = 0

  for (const item of cartDoc.items) {
    const product = productMap.get(item.product.toString())
    if (!product || product.isActive === false || product.stock <= 0) {
      changed = true
      continue
    }

    const clampedQty = Math.min(item.quantity, product.stock)
    if (clampedQty !== item.quantity) {
      changed = true
    }

    const regularPrice = product.price
    const hasDiscount =
      product.discountPrice !== null &&
      product.discountPrice !== undefined &&
      product.discountPrice < regularPrice
    const unitPrice = hasDiscount ? product.discountPrice : regularPrice
    const itemSubtotal = unitPrice * clampedQty
    const itemDiscount = hasDiscount ? (regularPrice - unitPrice) * clampedQty : 0

    if (
      item.price !== regularPrice ||
      item.discountPrice !== (hasDiscount ? unitPrice : null) ||
      item.itemSubtotal !== itemSubtotal ||
      item.name !== product.name ||
      item.image !== product.image
    ) {
      changed = true
    }

    updatedItems.push({
      _id: item._id,
      product: product._id,
      name: product.name,
      image: product.image,
      size: item.size,
      color: item.color,
      quantity: clampedQty,
      price: regularPrice,
      discountPrice: hasDiscount ? unitPrice : null,
      itemSubtotal,
    })

    formattedItems.push({
      id: item._id ? item._id.toString() : undefined,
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
      size: item.size,
      color: item.color,
      quantity: clampedQty,
      unitPrice,
      regularPrice,
      discountPrice: hasDiscount ? unitPrice : null,
      itemSubtotal,
    })

    totalQuantity += clampedQty
    cartSubtotal += itemSubtotal
    totalDiscount += itemDiscount
  }

  if (changed) {
    cartDoc.items = updatedItems
  }

  return {
    changed,
    summary: {
      items: formattedItems,
      totalQuantity,
      cartSubtotal,
      totalDiscount,
      finalTotal: Math.max(0, cartSubtotal),
    },
  }
}

/**
 * Evaluates a coupon against a recalculated cart summary on the backend.
 * Never trusts frontend-supplied totals.
 */
export function evaluateCoupon({ coupon, summary, userId, now = new Date() }) {
  if (!coupon || !coupon.isActive) {
    return { ok: false, status: 400, message: 'This coupon is invalid or inactive.' }
  }

  if (coupon.startDate && new Date(coupon.startDate) > now) {
    return { ok: false, status: 400, message: 'This coupon is not active yet.' }
  }

  if (coupon.expiryDate && new Date(coupon.expiryDate) < now) {
    return { ok: false, status: 400, message: 'This coupon has expired.' }
  }

  if (coupon.usageLimit !== null && coupon.usageLimit !== undefined && coupon.usedCount >= coupon.usageLimit) {
    return { ok: false, status: 400, message: 'This coupon has reached its overall usage limit.' }
  }

  const userRecord = (coupon.userUsage || []).find(
    (u) => u.user.toString() === userId.toString()
  )
  const userUsed = userRecord ? userRecord.count : 0
  if (
    coupon.usageLimitPerUser !== null &&
    coupon.usageLimitPerUser !== undefined &&
    userUsed >= coupon.usageLimitPerUser
  ) {
    return {
      ok: false,
      status: 400,
      message: 'You have already reached the usage limit for this coupon.',
    }
  }

  const categories = (coupon.applicableCategories || []).map((c) => c.toLowerCase())
  const eligibleSubtotal =
    categories.length === 0
      ? summary.cartSubtotal
      : summary.items.reduce((sum, item) => {
          const cat = String(item.product?.category || '').toLowerCase()
          const col = String(item.product?.collection || '').toLowerCase()
          return categories.includes(cat) || categories.includes(col)
            ? sum + item.itemSubtotal
            : sum
        }, 0)

  if (eligibleSubtotal <= 0) {
    return {
      ok: false,
      status: 400,
      message: 'This coupon does not apply to any items in your bag.',
    }
  }

  if (eligibleSubtotal < (coupon.minOrderAmount || 0)) {
    return {
      ok: false,
      status: 400,
      message: `Minimum eligible order of ₹${coupon.minOrderAmount} required for ${coupon.code}.`,
    }
  }

  let couponDiscount =
    coupon.discountType === 'percentage'
      ? Math.round((eligibleSubtotal * coupon.discountValue) / 100)
      : Math.round(coupon.discountValue)

  if (
    coupon.maxDiscountAmount !== null &&
    coupon.maxDiscountAmount !== undefined &&
    couponDiscount > coupon.maxDiscountAmount
  ) {
    couponDiscount = Math.round(coupon.maxDiscountAmount)
  }

  couponDiscount = Math.max(0, Math.min(couponDiscount, eligibleSubtotal))
  const finalPayableAmount = Math.max(0, summary.cartSubtotal - couponDiscount)

  return {
    ok: true,
    status: 200,
    result: {
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      cartSubtotal: summary.cartSubtotal,
      eligibleSubtotal,
      productDiscounts: summary.totalDiscount,
      couponDiscount,
      finalPayableAmount,
    },
  }
}
