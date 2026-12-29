import Address from '../models/Address.js'
import { validateShippingAddress } from '../utils/orderHelpers.js'
import { asyncHandler } from '../middleware/errorHandler.js'

/**
 * GET /api/addresses (User)
 */
export const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ user: req.user._id }).sort({ isDefault: -1, updatedAt: -1 })
  return res.status(200).json({ success: true, addresses })
})

/**
 * POST /api/addresses (User)
 */
export const createAddress = asyncHandler(async (req, res) => {
  const err = validateShippingAddress(req.body)
  if (err) return res.status(400).json({ success: false, message: err })

  const isDefault = Boolean(req.body.isDefault)
  if (isDefault) {
    await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } })
  }

  const address = await Address.create({
    user: req.user._id,
    fullName: String(req.body.fullName).trim(),
    phone: String(req.body.phone).trim(),
    email: String(req.body.email).trim().toLowerCase(),
    addressLine1: String(req.body.addressLine1).trim(),
    addressLine2: String(req.body.addressLine2 || '').trim(),
    city: String(req.body.city).trim(),
    state: String(req.body.state || '').trim(),
    postalCode: String(req.body.postalCode).trim(),
    country: String(req.body.country || 'India').trim(),
    addressType: req.body.addressType || 'Home',
    isDefault,
  })

  return res.status(201).json({ success: true, message: 'Address saved.', address })
})

/**
 * PUT /api/addresses/:id (User)
 */
export const updateAddress = asyncHandler(async (req, res) => {
  const existing = await Address.findById(req.params.id)
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Address not found.' })
  }
  if (existing.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Forbidden: cannot edit another user address.' })
  }

  const merged = { ...existing.toObject(), ...req.body }
  const err = validateShippingAddress(merged)
  if (err) return res.status(400).json({ success: false, message: err })

  if (req.body.isDefault === true) {
    await Address.updateMany(
      { user: req.user._id, _id: { $ne: existing._id } },
      { $set: { isDefault: false } }
    )
  }

  const updated = await Address.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        fullName: String(merged.fullName).trim(),
        phone: String(merged.phone).trim(),
        email: String(merged.email).trim().toLowerCase(),
        addressLine1: String(merged.addressLine1).trim(),
        addressLine2: String(merged.addressLine2 || '').trim(),
        city: String(merged.city).trim(),
        state: String(merged.state || '').trim(),
        postalCode: String(merged.postalCode).trim(),
        country: String(merged.country || 'India').trim(),
        addressType: merged.addressType || 'Home',
        isDefault: Boolean(merged.isDefault),
      },
    },
    { new: true, runValidators: true }
  )

  return res.status(200).json({ success: true, message: 'Address updated.', address: updated })
})

/**
 * DELETE /api/addresses/:id (User)
 */
export const deleteAddress = asyncHandler(async (req, res) => {
  const existing = await Address.findById(req.params.id)
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Address not found.' })
  }
  if (existing.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Forbidden: cannot delete another user address.' })
  }

  await Address.findByIdAndDelete(req.params.id)
  return res.status(200).json({ success: true, message: 'Address deleted.' })
})
