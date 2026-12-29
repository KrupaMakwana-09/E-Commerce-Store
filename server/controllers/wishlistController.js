import Wishlist from '../models/Wishlist.js'
import Cart from '../models/Cart.js'
import Product from '../models/Product.js'
import { recalculateCart } from '../utils/pricing.js'
import { asyncHandler } from '../middleware/errorHandler.js'

async function getOrCreateWishlist(userId) {
  let wishlist = await Wishlist.findOne({ user: userId })
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, products: [] })
  }
  return wishlist
}

async function resolveActiveWishlistProducts(wishlist) {
  const ids = wishlist.products.map((id) => id.toString())
  if (ids.length === 0) return []

  const activeProducts = await Product.find({
    _id: { $in: ids },
    isActive: { $ne: false },
  })
  const activeSet = new Set(activeProducts.map((p) => p._id.toString()))

  if (activeSet.size !== wishlist.products.length) {
    wishlist.products = wishlist.products.filter((id) => activeSet.has(id.toString()))
    await wishlist.save()
  }

  return activeProducts
}

/**
 * GET /api/wishlist (User)
 */
export const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await getOrCreateWishlist(req.user._id)
  const products = await resolveActiveWishlistProducts(wishlist)

  return res.status(200).json({
    success: true,
    count: products.length,
    products,
  })
})

/**
 * POST /api/wishlist (User)
 */
export const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body
  if (!productId) {
    return res.status(400).json({ success: false, message: 'Product ID is required.' })
  }

  const product = await Product.findById(productId)
  if (!product || product.isActive === false) {
    return res.status(404).json({ success: false, message: 'Product is unavailable.' })
  }

  const wishlist = await getOrCreateWishlist(req.user._id)
  const alreadySaved = wishlist.products.some((id) => id.toString() === product._id.toString())
  if (!alreadySaved) {
    wishlist.products.push(product._id)
    await wishlist.save()
  }

  const products = await resolveActiveWishlistProducts(wishlist)
  return res.status(200).json({
    success: true,
    message: alreadySaved ? 'Product is already in your wishlist.' : 'Added to wishlist.',
    count: products.length,
    products,
  })
})

/**
 * DELETE /api/wishlist/:productId (User)
 */
export const removeFromWishlist = asyncHandler(async (req, res) => {
  const wishlist = await getOrCreateWishlist(req.user._id)
  const before = wishlist.products.length
  wishlist.products = wishlist.products.filter(
    (id) => id.toString() !== req.params.productId
  )

  if (wishlist.products.length === before) {
    return res.status(404).json({ success: false, message: 'Product not found in wishlist.' })
  }

  await wishlist.save()
  const products = await resolveActiveWishlistProducts(wishlist)

  return res.status(200).json({
    success: true,
    message: 'Removed from wishlist.',
    count: products.length,
    products,
  })
})

/**
 * POST /api/wishlist/:productId/move-to-cart (User)
 */
export const moveToCart = asyncHandler(async (req, res) => {
  const { productId } = req.params
  const { size, color, quantity = 1 } = req.body || {}
  const qty = Number(quantity)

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

  let cart = await Cart.findOne({ user: req.user._id })
  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [] })
  }

  const selectedSize = String(size || product.sizes?.[0] || 'M').trim()
  const selectedColor = String(color || product.colors?.[0]?.name || 'Default').trim()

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

  const wishlist = await getOrCreateWishlist(req.user._id)
  wishlist.products = wishlist.products.filter((id) => id.toString() !== product._id.toString())
  await wishlist.save()
  const products = await resolveActiveWishlistProducts(wishlist)

  return res.status(200).json({
    success: true,
    message: 'Moved to cart.',
    cart: summary,
    wishlist: { count: products.length, products },
  })
})
