import Product, { ALLOWED_CATEGORIES, slugifyText } from '../models/Product.js'
import User from '../models/User.js'
import { extractBearerToken, verifyToken } from '../utils/jwt.js'
import { asyncHandler } from '../middleware/errorHandler.js'

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Resolves whether the current public request also carries a valid admin token
 * so admins can inspect inactive products without breaking public access.
 */
async function isRequestFromAdmin(req) {
  const token = extractBearerToken(req)
  if (!token) return false
  try {
    const payload = verifyToken(token)
    if (payload.role !== 'admin') return false
    const user = await User.findById(payload.sub).select('+tokenVersion')
    if (!user || user.role !== 'admin') return false
    return (user.tokenVersion ?? 0) === (payload.tv ?? 0)
  } catch {
    return false
  }
}

function normalizeProductPayload(body, isUpdate = false) {
  const payload = {}

  if (body.name !== undefined) payload.name = String(body.name).trim()
  if (body.slug !== undefined) payload.slug = slugifyText(body.slug)
  if (body.sku !== undefined) payload.sku = String(body.sku).trim().toUpperCase()
  if (body.description !== undefined) payload.description = String(body.description).trim()
  if (body.brand !== undefined) payload.brand = String(body.brand).trim()
  if (body.collection !== undefined) payload.collection = body.collection
  if (body.category !== undefined) payload.category = String(body.category).trim()

  const subCat = body.subCategory ?? body.subcategory
  if (subCat !== undefined) payload.subCategory = String(subCat).trim()

  if (body.ageGroup !== undefined) payload.ageGroup = String(body.ageGroup).trim()
  if (body.badge !== undefined) payload.badge = String(body.badge).trim()
  if (body.fabric !== undefined) payload.fabric = String(body.fabric).trim()
  if (body.care !== undefined) payload.care = String(body.care).trim()
  if (body.fit !== undefined) payload.fit = String(body.fit).trim()
  if (body.occasion !== undefined) payload.occasion = String(body.occasion).trim()

  if (body.price !== undefined) payload.price = Number(body.price)
  if (body.discountPrice !== undefined) {
    payload.discountPrice = body.discountPrice === null || body.discountPrice === '' ? null : Number(body.discountPrice)
  }
  if (body.originalPrice !== undefined) {
    payload.originalPrice = body.originalPrice === null || body.originalPrice === '' ? undefined : Number(body.originalPrice)
  }
  if (body.stock !== undefined) payload.stock = Number(body.stock)

  if (Array.isArray(body.images)) {
    payload.images = body.images.map((u) => String(u).trim()).filter(Boolean)
  }
  if (Array.isArray(body.imageAssets)) {
    payload.imageAssets = body.imageAssets
      .filter((a) => a && a.url && a.publicId)
      .map((a) => ({ url: String(a.url).trim(), publicId: String(a.publicId).trim(), isMain: Boolean(a.isMain) }))
  }
  if (body.image !== undefined) {
    payload.image = String(body.image).trim()
  } else if (!isUpdate && payload.images?.length) {
    payload.image = payload.images[0]
  }
  if (Array.isArray(body.gallery)) {
    payload.gallery = body.gallery.map((u) => String(u).trim()).filter(Boolean)
  } else if (payload.images?.length) {
    payload.gallery = [...payload.images]
  }

  if (Array.isArray(body.sizes)) {
    payload.sizes = body.sizes.map((s) => String(s).trim()).filter(Boolean)
  }
  if (Array.isArray(body.colors)) {
    payload.colors = body.colors
  }

  if (body.isFeatured !== undefined) payload.isFeatured = Boolean(body.isFeatured)
  if (body.featured !== undefined && body.isFeatured === undefined) payload.isFeatured = Boolean(body.featured)
  if (body.isNewArrival !== undefined) payload.isNewArrival = Boolean(body.isNewArrival)
  if (body.newArrival !== undefined && body.isNewArrival === undefined) payload.isNewArrival = Boolean(body.newArrival)
  if (body.isBestSeller !== undefined) payload.isBestSeller = Boolean(body.isBestSeller)
  if (body.isOffer !== undefined) payload.isOffer = Boolean(body.isOffer)
  if (body.isActive !== undefined) payload.isActive = Boolean(body.isActive)

  if (!isUpdate && !payload.slug && payload.name) {
    payload.slug = slugifyText(payload.name)
  }

  return payload
}

function validateNumericFields(payload) {
  if (payload.price !== undefined && (!Number.isFinite(payload.price) || payload.price < 0)) {
    return 'Price must be a valid non-negative number.'
  }
  if (
    payload.discountPrice !== undefined &&
    payload.discountPrice !== null &&
    (!Number.isFinite(payload.discountPrice) || payload.discountPrice < 0)
  ) {
    return 'Discount price must be a valid non-negative number.'
  }
  if (
    payload.originalPrice !== undefined &&
    (!Number.isFinite(payload.originalPrice) || payload.originalPrice < 0)
  ) {
    return 'Original price must be a valid non-negative number.'
  }
  if (payload.stock !== undefined && (!Number.isFinite(payload.stock) || payload.stock < 0)) {
    return 'Stock quantity must be a valid non-negative number.'
  }
  if (
    payload.price !== undefined &&
    payload.discountPrice !== undefined &&
    payload.discountPrice !== null &&
    payload.discountPrice > payload.price
  ) {
    return 'Discount price cannot exceed regular price.'
  }
  if (payload.category !== undefined && !ALLOWED_CATEGORIES.includes(payload.category)) {
    return `Category must be one of: ${ALLOWED_CATEGORIES.join(', ')}.`
  }
  return null
}

/**
 * GET /api/products (Public; admins may pass includeInactive=true)
 */
export const getProducts = asyncHandler(async (req, res) => {
  const {
    search,
    collection,
    category,
    subcategory,
    subCategory,
    minPrice,
    maxPrice,
    size,
    color,
    available,
    inStock,
    featured,
    newArrivals,
    offers,
    sort = 'newest',
    page = '1',
    limit = '12',
    includeInactive,
  } = req.query

  const filter = {}

  const canViewInactive = includeInactive === 'true' && (await isRequestFromAdmin(req))
  if (!canViewInactive) {
    filter.isActive = { $ne: false }
  }

  if (collection) filter.collection = collection
  if (category) filter.category = category

  const subCat = subcategory || subCategory
  if (subCat) {
    filter.subCategory = { $regex: `^${escapeRegex(subCat)}$`, $options: 'i' }
  }

  if (search) {
    const pattern = { $regex: escapeRegex(search.trim()), $options: 'i' }
    filter.$or = [{ name: pattern }, { description: pattern }]
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    const priceFilter = {}
    if (minPrice !== undefined && minPrice !== '') {
      const min = Number(minPrice)
      if (!Number.isFinite(min) || min < 0) {
        return res.status(400).json({ success: false, message: 'minPrice must be a non-negative number.' })
      }
      priceFilter.$gte = min
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      const max = Number(maxPrice)
      if (!Number.isFinite(max) || max < 0) {
        return res.status(400).json({ success: false, message: 'maxPrice must be a non-negative number.' })
      }
      priceFilter.$lte = max
    }
    if (Object.keys(priceFilter).length > 0) filter.price = priceFilter
  }

  if (size) {
    const sizes = String(size)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (sizes.length > 0) filter.sizes = { $in: sizes }
  }

  if (color) {
    filter['colors.name'] = { $regex: escapeRegex(color.trim()), $options: 'i' }
  }

  const stockFlag = available ?? inStock
  if (stockFlag === 'true') filter.stock = { $gt: 0 }
  else if (stockFlag === 'false') filter.stock = 0

  if (featured === 'true') filter.isFeatured = true
  if (newArrivals === 'true') filter.isNewArrival = true
  if (offers === 'true') filter.isOffer = true

  const SORT_MAP = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    price_asc: { price: 1 },
    'price-asc': { price: 1 },
    price_desc: { price: -1 },
    'price-desc': { price: -1 },
    popular: { reviewCount: -1, rating: -1, createdAt: -1 },
    popularity: { reviewCount: -1, rating: -1, createdAt: -1 },
  }
  const sortOrder = SORT_MAP[sort] || SORT_MAP.newest

  const pageNum = Math.max(1, parseInt(page, 10) || 1)
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12))
  const skip = (pageNum - 1) * limitNum

  const [products, totalProducts] = await Promise.all([
    Product.find(filter).sort(sortOrder).skip(skip).limit(limitNum),
    Product.countDocuments(filter),
  ])

  const totalPages = Math.max(1, Math.ceil(totalProducts / limitNum))

  return res.status(200).json({
    success: true,
    products,
    page: pageNum,
    limit: limitNum,
    totalProducts,
    totalPages,
  })
})

/**
 * GET /api/products/:id (Public)
 */
export const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found.' })
  }
  if (product.isActive === false && !(await isRequestFromAdmin(req))) {
    return res.status(404).json({ success: false, message: 'Product not found.' })
  }
  return res.status(200).json({ success: true, product })
})

/**
 * GET /api/products/slug/:slug (Public)
 */
export const getProductBySlug = asyncHandler(async (req, res) => {
  const slug = slugifyText(req.params.slug)
  const product = await Product.findOne({ slug })
  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found.' })
  }
  if (product.isActive === false && !(await isRequestFromAdmin(req))) {
    return res.status(404).json({ success: false, message: 'Product not found.' })
  }
  return res.status(200).json({ success: true, product })
})

/**
 * POST /api/products (Admin only)
 */
export const createProduct = asyncHandler(async (req, res) => {
  const payload = normalizeProductPayload(req.body, false)

  if (!payload.name || !payload.description || !payload.category || !payload.subCategory || !payload.sku || payload.price === undefined || !payload.image) {
    return res.status(400).json({
      success: false,
      message: 'Name, slug/SKU, description, category, subcategory, price, and image are required.',
    })
  }

  const validationError = validateNumericFields(payload)
  if (validationError) {
    return res.status(400).json({ success: false, message: validationError })
  }

  const duplicate = await Product.findOne({
    $or: [{ sku: payload.sku }, { slug: payload.slug }],
  }).lean()
  if (duplicate) {
    const field = duplicate.sku === payload.sku ? 'SKU' : 'slug'
    return res.status(409).json({
      success: false,
      message: `A product with this ${field} already exists.`,
    })
  }

  const product = await Product.create(payload)
  return res.status(201).json({
    success: true,
    message: 'Product created successfully.',
    product,
  })
})

/**
 * PUT / PATCH /api/products/:id (Admin only)
 */
export const updateProduct = asyncHandler(async (req, res) => {
  const existing = await Product.findById(req.params.id)
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Product not found.' })
  }

  const payload = normalizeProductPayload(req.body, true)
  const validationError = validateNumericFields({
    price: payload.price ?? existing.price,
    discountPrice: payload.discountPrice !== undefined ? payload.discountPrice : existing.discountPrice,
    originalPrice: payload.originalPrice,
    stock: payload.stock,
    category: payload.category,
  })
  if (validationError) {
    return res.status(400).json({ success: false, message: validationError })
  }

  if (payload.sku || payload.slug) {
    const orConditions = []
    if (payload.sku) orConditions.push({ sku: payload.sku })
    if (payload.slug) orConditions.push({ slug: payload.slug })

    const conflict = await Product.findOne({
      _id: { $ne: existing._id },
      $or: orConditions,
    }).lean()
    if (conflict) {
      const field = payload.sku && conflict.sku === payload.sku ? 'SKU' : 'slug'
      return res.status(409).json({
        success: false,
        message: `Another product with this ${field} already exists.`,
      })
    }
  }

  const updated = await Product.findByIdAndUpdate(
    req.params.id,
    { $set: payload },
    { new: true, runValidators: true }
  )

  return res.status(200).json({
    success: true,
    message: 'Product updated successfully.',
    product: updated,
  })
})

/**
 * DELETE /api/products/:id (Admin only)
 */
export const deleteProduct = asyncHandler(async (req, res) => {
  const archived = await Product.findByIdAndUpdate(
    req.params.id,
    { $set: { isActive: false } },
    { new: true, runValidators: true }
  )
  if (!archived) {
    return res.status(404).json({ success: false, message: 'Product not found.' })
  }
  return res.status(200).json({
    success: true,
    message: 'Product archived successfully.',
    product: archived,
  })
})
