import Coupon from '../models/Coupon.js'
import Cart from '../models/Cart.js'
import { recalculateCart, evaluateCoupon } from '../utils/pricing.js'
import { asyncHandler } from '../middleware/errorHandler.js'

/**
 * POST /api/coupons/validate (User)
 * Validates a coupon against the user's live DB cart and optional atomic apply.
 */
export const validateCoupon = asyncHandler(async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase()
  const apply = Boolean(req.body.apply)

  if (!code) {
    return res.status(400).json({ success: false, message: 'Coupon code is required.' })
  }

  const cart = await Cart.findOne({ user: req.user._id })
  if (!cart || cart.items.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Add items to your bag before applying a coupon.',
    })
  }

  const { changed, summary } = await recalculateCart(cart)
  if (changed) await cart.save()

  if (summary.items.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No eligible active items in your bag.',
    })
  }

  const coupon = await Coupon.findOne({ code })
  const evaluation = evaluateCoupon({
    coupon,
    summary,
    userId: req.user._id,
  })

  if (!evaluation.ok) {
    return res.status(evaluation.status).json({
      success: false,
      message: evaluation.message,
    })
  }

  if (apply) {
    // Atomic conditional update to prevent concurrent requests exceeding usage limits
    const now = new Date()
    const baseFilter = {
      _id: coupon._id,
      isActive: true,
      expiryDate: { $gte: now },
      $or: [{ startDate: { $lte: now } }, { startDate: null }],
      ...(coupon.usageLimit !== null && coupon.usageLimit !== undefined
        ? { usedCount: { $lt: coupon.usageLimit } }
        : {}),
    }

    const hasUserEntry = (coupon.userUsage || []).some(
      (u) => u.user.toString() === req.user._id.toString()
    )

    let updated
    if (hasUserEntry) {
      updated = await Coupon.findOneAndUpdate(
        {
          ...baseFilter,
          userUsage: {
            $elemMatch: {
              user: req.user._id,
              ...(coupon.usageLimitPerUser !== null && coupon.usageLimitPerUser !== undefined
                ? { count: { $lt: coupon.usageLimitPerUser } }
                : {}),
            },
          },
        },
        {
          $inc: {
            usedCount: 1,
            'userUsage.$.count': 1,
          },
        },
        { new: true }
      )
    } else {
      updated = await Coupon.findOneAndUpdate(
        {
          ...baseFilter,
          'userUsage.user': { $ne: req.user._id },
        },
        {
          $inc: { usedCount: 1 },
          $push: { userUsage: { user: req.user._id, count: 1 } },
        },
        { new: true }
      )
    }

    if (!updated) {
      return res.status(409).json({
        success: false,
        message: 'Coupon usage limit reached.',
      })
    }
  }

  return res.status(200).json({
    success: true,
    message: `${coupon.code} applied successfully.`,
    ...evaluation.result,
  })
})

/**
 * GET /api/coupons (Admin)
 */
export const getAllCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 })
  return res.status(200).json({
    success: true,
    count: coupons.length,
    coupons,
  })
})

/**
 * POST /api/coupons (Admin)
 */
export const createCoupon = asyncHandler(async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase()
  const {
    description = '',
    discountType,
    discountValue,
    minOrderAmount = 0,
    maxDiscountAmount = null,
    startDate,
    expiryDate,
    usageLimit = null,
    usageLimitPerUser = 1,
    applicableCategories = [],
    isActive = true,
  } = req.body

  if (!code || !discountType || discountValue === undefined || !expiryDate) {
    return res.status(400).json({
      success: false,
      message: 'Code, discountType, discountValue, and expiryDate are required.',
    })
  }

  const existing = await Coupon.findOne({ code }).lean()
  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'A coupon with this code already exists.',
    })
  }

  const coupon = await Coupon.create({
    code,
    description,
    discountType,
    discountValue: Number(discountValue),
    minOrderAmount: Number(minOrderAmount) || 0,
    maxDiscountAmount: maxDiscountAmount === null || maxDiscountAmount === '' ? null : Number(maxDiscountAmount),
    ...(startDate ? { startDate: new Date(startDate) } : {}),
    expiryDate: new Date(expiryDate),
    usageLimit: usageLimit === null || usageLimit === '' ? null : Number(usageLimit),
    usageLimitPerUser: usageLimitPerUser === null || usageLimitPerUser === '' ? 1 : Number(usageLimitPerUser),
    applicableCategories: Array.isArray(applicableCategories) ? applicableCategories : [],
    isActive: Boolean(isActive),
  })

  return res.status(201).json({
    success: true,
    message: 'Coupon created successfully.',
    coupon,
  })
})

/**
 * PUT /api/coupons/:id (Admin)
 */
export const updateCoupon = asyncHandler(async (req, res) => {
  const existing = await Coupon.findById(req.params.id)
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Coupon not found.' })
  }

  const editableFields = [
    'code',
    'description',
    'discountType',
    'discountValue',
    'minOrderAmount',
    'maxDiscountAmount',
    'startDate',
    'expiryDate',
    'usageLimit',
    'usageLimitPerUser',
    'applicableCategories',
    'isActive',
  ]
  const updates = Object.fromEntries(
    editableFields
      .filter((field) => Object.prototype.hasOwnProperty.call(req.body || {}, field))
      .map((field) => [field, req.body[field]])
  )
  if (updates.code !== undefined) {
    updates.code = String(updates.code).trim().toUpperCase()
    const conflict = await Coupon.findOne({
      _id: { $ne: existing._id },
      code: updates.code,
    }).lean()
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: 'Another coupon with this code already exists.',
      })
    }
  }
  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ success: false, message: 'No editable coupon fields provided.' })
  }

  const updated = await Coupon.findByIdAndUpdate(
    req.params.id,
    { $set: updates },
    { new: true, runValidators: true }
  )

  return res.status(200).json({
    success: true,
    message: 'Coupon updated successfully.',
    coupon: updated,
  })
})

/**
 * DELETE /api/coupons/:id (Admin)
 */
export const deleteCoupon = asyncHandler(async (req, res) => {
  const deleted = await Coupon.findByIdAndDelete(req.params.id)
  if (!deleted) {
    return res.status(404).json({ success: false, message: 'Coupon not found.' })
  }
  return res.status(200).json({
    success: true,
    message: 'Coupon deleted successfully.',
  })
})
