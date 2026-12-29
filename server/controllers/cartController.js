import Cart from '../models/Cart.js'
import Product from '../models/Product.js'
import { recalculateCart } from '../utils/pricing.js'
import { asyncHandler } from '../middleware/errorHandler.js'

async function getOrCreateCart(userId) {
  let cart = await Cart.findOne({ user: userId })
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] })
  }
  return cart
}

/**
 * GET /api/cart (User)
 */
export const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id)
  const { changed, summary } = await recalculateCart(cart)
  if (changed) await cart.save()

  return res.status(200).json({ success: true, ...summary })
})

/**
 * POST /api/cart (User)
 * Adds an item or increments quantity if (product, size, color) already exists.
 */
export const addToCart = asyncHandler(async (req, res) => {
  const { productId, size, color, quantity = 1 } = req.body
  const qty = Number(quantity)

  if (!productId) {
    return res.status(400).json({ success: false, message: 'Product ID is required.' })
  }
  if (!Number.isInteger(qty) || qty <= 0) {
    return res.status(400).json({ success: false, message: 'Quantity must be a positive integer.' })
  }

  const product = await Product.findById(productId)
  if (!product || product.isActive === false) {
    return res.status(404).json({ success: false, message: 'Product is unavailable.' })
  }
  if (product.stock <= 0) {
    return res.status(400).json({ success: false, message: 'This product is currently out of stock.' })
  }

  const selectedSize = String(size || product.sizes?.[0] || 'M').trim()
  const selectedColor = String(color || product.colors?.[0]?.name || 'Default').trim()

  const cart = await getOrCreateCart(req.user._id)
  const existing = cart.items.find(
    (i) =>
      i.product.toString() === product._id.toString() &&
      i.size === selectedSize &&
      i.color === selectedColor
  )

  const desiredQty = (existing ? existing.quantity : 0) + qty
  if (desiredQty > product.stock) {
    return res.status(400).json({
      success: false,
      message: `Only ${product.stock} unit(s) available in stock.`,
    })
  }

  const hasDiscount =
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    product.discountPrice < product.price
  const unitPrice = hasDiscount ? product.discountPrice : product.price

  if (existing) {
    existing.quantity = desiredQty
    existing.price = product.price
    existing.discountPrice = hasDiscount ? unitPrice : null
    existing.itemSubtotal = unitPrice * desiredQty
  } else {
    cart.items.push({
      product: product._id,
      name: product.name,
      image: product.image,
      size: selectedSize,
      color: selectedColor,
      quantity: desiredQty,
      price: product.price,
      discountPrice: hasDiscount ? unitPrice : null,
      itemSubtotal: unitPrice * desiredQty,
    })
  }

  await cart.save()
  const { summary } = await recalculateCart(cart)
  await cart.save()

  return res.status(200).json({
    success: true,
    message: 'Item added to cart.',
    ...summary,
  })
})

/**
 * PATCH /api/cart/:itemId (User)
 */
export const updateCartItem = asyncHandler(async (req, res) => {
  const qty = Number(req.body.quantity)
  if (!Number.isInteger(qty) || qty <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Quantity must be a positive integer. Use DELETE to remove an item.',
    })
  }

  const cart = await getOrCreateCart(req.user._id)
  const item = cart.items.find((i) => i._id.toString() === req.params.itemId)
  if (!item) {
    return res.status(404).json({ success: false, message: 'Cart item not found.' })
  }

  const product = await Product.findById(item.product)
  if (!product || product.isActive === false || product.stock <= 0) {
    cart.items = cart.items.filter((i) => i._id.toString() !== req.params.itemId)
    await cart.save()
    return res.status(400).json({
      success: false,
      message: 'Product is no longer available and was removed from your cart.',
    })
  }

  if (qty > product.stock) {
    return res.status(400).json({
      success: false,
      message: `Only ${product.stock} unit(s) available in stock.`,
    })
  }

  item.quantity = qty
  await cart.save()
  const { summary } = await recalculateCart(cart)
  await cart.save()

  return res.status(200).json({
    success: true,
    message: 'Cart updated.',
    ...summary,
  })
})

/**
 * DELETE /api/cart/:itemId (User)
 */
export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id)
  const before = cart.items.length
  cart.items = cart.items.filter((i) => i._id.toString() !== req.params.itemId)

  if (cart.items.length === before) {
    return res.status(404).json({ success: false, message: 'Cart item not found.' })
  }

  await cart.save()
  const { summary } = await recalculateCart(cart)
  await cart.save()

  return res.status(200).json({
    success: true,
    message: 'Item removed from cart.',
    ...summary,
  })
})

/**
 * DELETE /api/cart (User)
 */
export const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id)
  cart.items = []
  await cart.save()

  return res.status(200).json({
    success: true,
    message: 'Cart cleared.',
    items: [],
    totalQuantity: 0,
    cartSubtotal: 0,
    totalDiscount: 0,
    finalTotal: 0,
  })
})

/**
 * POST /api/cart/sync (User)
 * Merges guest items into authenticated user's cart using live DB prices & stock.
 */
export const syncCart = asyncHandler(async (req, res) => {
  const incoming = Array.isArray(req.body.items) ? req.body.items : []
  const cart = await getOrCreateCart(req.user._id)

  for (const entry of incoming) {
    if (!entry?.productId) continue
    const qty = Number(entry.quantity)
    if (!Number.isInteger(qty) || qty <= 0) continue

    const product = await Product.findById(entry.productId)
    if (!product || product.isActive === false || product.stock <= 0) continue

    const selectedSize = String(entry.size || product.sizes?.[0] || 'M').trim()
    const selectedColor = String(entry.color || product.colors?.[0]?.name || 'Default').trim()

    const existing = cart.items.find(
      (i) =>
        i.product.toString() === product._id.toString() &&
        i.size === selectedSize &&
        i.color === selectedColor
    )

    const mergedQty = Math.min(product.stock, (existing ? existing.quantity : 0) + qty)
    const hasDiscount =
      product.discountPrice !== null &&
      product.discountPrice !== undefined &&
      product.discountPrice < product.price
    const unitPrice = hasDiscount ? product.discountPrice : product.price

    if (existing) {
      existing.quantity = mergedQty
    } else {
      cart.items.push({
        product: product._id,
        name: product.name,
        image: product.image,
        size: selectedSize,
        color: selectedColor,
        quantity: mergedQty,
        price: product.price,
        discountPrice: hasDiscount ? unitPrice : null,
        itemSubtotal: unitPrice * mergedQty,
      })
    }
  }

  await cart.save()
  const { summary } = await recalculateCart(cart)
  await cart.save()

  return res.status(200).json({
    success: true,
    message: 'Cart synced.',
    ...summary,
  })
})
