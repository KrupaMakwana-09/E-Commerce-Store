import crypto from 'node:crypto'
import User from '../models/User.js'
import Order from '../models/Order.js'
import { signToken } from '../utils/jwt.js'
import { asyncHandler } from '../middleware/errorHandler.js'
import { notifyNewCustomer } from '../services/notificationService.js'
import { sendEmail } from '../utils/emailService.js'
import { passwordResetEmail } from '../utils/emailTemplates.js'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 6
const MAX_BCRYPT_PASSWORD_BYTES = 72

function exceedsBcryptPasswordLimit(password) {
  return Buffer.byteLength(password, 'utf8') > MAX_BCRYPT_PASSWORD_BYTES
}

function isValidPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '')
  return digits.length >= 7 && digits.length <= 15
}

/**
 * POST /api/auth/register (alias: /api/auth/signup)
 * Registers a new customer account (role is always forced to 'user').
 */
export const register = asyncHandler(async (req, res) => {
  const rawName = req.body.fullName ?? req.body.name ?? ''
  const fullName = String(rawName).trim()
  const email = String(req.body.email || '').trim().toLowerCase()
  const phone = String(req.body.phone || '').trim()
  const password = String(req.body.password || '')
  const confirmPassword = req.body.confirmPassword

  if (!fullName || !email || !phone || !password) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, phone, and password are all required.',
    })
  }

  if (fullName.length < 2) {
    return res.status(400).json({
      success: false,
      message: 'Full name must be at least 2 characters.',
    })
  }

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address.',
    })
  }

  if (!isValidPhone(phone)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid phone number (7–15 digits).',
    })
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({
      success: false,
      message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    })
  }
  if (exceedsBcryptPasswordLimit(password)) {
    return res.status(400).json({
      success: false,
      message: `Password must not exceed ${MAX_BCRYPT_PASSWORD_BYTES} UTF-8 bytes.`,
    })
  }
  if (typeof confirmPassword !== 'string' || !confirmPassword) {
    return res.status(400).json({
      success: false,
      message: 'Please confirm your password.',
    })
  }
  if (password !== confirmPassword) {
    return res.status(400).json({
      success: false,
      message: 'Passwords do not match.',
    })
  }

  const existing = await User.findOne({ email }).lean()
  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'An account with this email already exists.',
    })
  }

  const user = new User({
    fullName,
    email,
    phone,
    role: 'user',
    tokenVersion: 0,
  })
  await user.setPassword(password)
  await user.save()

  const token = signToken(user)
  notifyNewCustomer(user).catch(() => {})

  return res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: user.toSafeJSON(),
  })
})

/**
 * POST /api/auth/login
 * Authenticates a user with email and password and returns a signed JWT.
 */
export const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = String(req.body.password || '')

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required.',
    })
  }

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address.',
    })
  }

  const user = await User.findOne({ email }).select('+passwordHash +tokenVersion')
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    })
  }

  const isMatch = await user.comparePassword(password)
  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    })
  }

  const token = signToken(user)

  return res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    token,
    user: user.toSafeJSON(),
  })
})

/**
 * GET /api/auth/me (Protected)
 * Returns the authenticated user's profile.
 */
export const getMe = asyncHandler(async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user.toSafeJSON(),
  })
})

/**
 * PUT /api/auth/me (alias: PATCH /api/auth/profile) (Protected)
 * Updates allowed profile fields only (fullName, phone).
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const updates = {}

  if (req.body.fullName !== undefined || req.body.name !== undefined) {
    const fullName = String(req.body.fullName ?? req.body.name).trim()
    if (fullName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Full name must be at least 2 characters.',
      })
    }
    updates.fullName = fullName
  }

  if (req.body.phone !== undefined) {
    const phone = String(req.body.phone).trim()
    if (!isValidPhone(phone)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid phone number (7–15 digits).',
      })
    }
    updates.phone = phone
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No valid profile fields provided to update.',
    })
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true }
  )

  return res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: user.toSafeJSON(),
  })
})

/**
 * PUT /api/auth/change-password (Protected)
 * Verifies current password, hashes new password, revokes previous tokens
 * by incrementing tokenVersion, and issues a fresh JWT for this session.
 */
export const changePassword = asyncHandler(async (req, res) => {
  const currentPassword = String(req.body.currentPassword || '')
  const newPassword = String(req.body.newPassword || '')

  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      message: 'Current password and new password are required.',
    })
  }

  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({
      success: false,
      message: `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    })
  }
  if (exceedsBcryptPasswordLimit(newPassword)) {
    return res.status(400).json({
      success: false,
      message: `New password must not exceed ${MAX_BCRYPT_PASSWORD_BYTES} UTF-8 bytes.`,
    })
  }

  if (currentPassword === newPassword) {
    return res.status(400).json({
      success: false,
      message: 'New password must be different from your current password.',
    })
  }

  const user = await User.findById(req.user._id).select('+passwordHash +tokenVersion')
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User account not found.',
    })
  }

  const isMatch = await user.comparePassword(currentPassword)
  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: 'Current password is incorrect.',
    })
  }

  await user.setPassword(newPassword)
  user.tokenVersion = (user.tokenVersion ?? 0) + 1
  await user.save()

  const token = signToken(user)

  return res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
    token,
    user: user.toSafeJSON(),
  })
})

/**
 * POST /api/auth/logout (Protected)
 * Revokes all active JWTs for this user by incrementing tokenVersion.
 */
export const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, {
    $inc: { tokenVersion: 1 },
  })

  return res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  })
})

/**
 * GET /api/auth/users (Protected + Admin only)
 * Returns all registered users without sensitive fields.
 */
export const getAllUsers = asyncHandler(async (_req, res) => {
  const [users, orderStats] = await Promise.all([
    User.find().sort({ createdAt: -1 }),
    Order.aggregate([
      { $match: { status: { $ne: 'Cancelled' }, paymentStatus: 'Paid' } },
      {
        $group: {
          _id: '$user',
          ordersCount: { $sum: 1 },
          totalSpent: { $sum: '$total' },
        },
      },
    ]),
  ])
  const statsByUser = new Map(
    orderStats.map((stats) => [String(stats._id), {
      ordersCount: stats.ordersCount,
      totalSpent: stats.totalSpent,
    }])
  )
  return res.status(200).json({
    success: true,
    count: users.length,
    users: users.map((user) => ({
      ...user.toSafeJSON(),
      ...(statsByUser.get(user._id.toString()) || { ordersCount: 0, totalSpent: 0 }),
    })),
  })
})

/**
 * POST /api/auth/admins (Protected + Existing Admin only)
 * Creates an administrator account. The role is forced on the server and
 * this route is never available to public registration.
 */
export const createAdmin = asyncHandler(async (req, res) => {
  const fullName = String(req.body.fullName ?? req.body.name ?? '').trim()
  const email = String(req.body.email || '').trim().toLowerCase()
  const phone = String(req.body.phone || '').trim()
  const password = String(req.body.password || '')

  if (!fullName || !email || !phone || !password) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, phone, and password are all required.',
    })
  }
  if (fullName.length < 2) {
    return res.status(400).json({
      success: false,
      message: 'Full name must be at least 2 characters.',
    })
  }
  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address.',
    })
  }
  if (!isValidPhone(phone)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid phone number (7–15 digits).',
    })
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({
      success: false,
      message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    })
  }
  if (exceedsBcryptPasswordLimit(password)) {
    return res.status(400).json({
      success: false,
      message: `Password must not exceed ${MAX_BCRYPT_PASSWORD_BYTES} UTF-8 bytes.`,
    })
  }

  const existing = await User.findOne({ email }).lean()
  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'An account with this email already exists.',
    })
  }

  const admin = new User({
    fullName,
    email,
    phone,
    role: 'admin',
    tokenVersion: 0,
  })
  await admin.setPassword(password)
  await admin.save()

  return res.status(201).json({
    success: true,
    message: 'Administrator account created successfully.',
    user: admin.toSafeJSON(),
  })
})

/**
 * POST /api/auth/forgot-password
 * Generates a single-use, 15-minute expiring reset token (stored hashed).
 */
export const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase()
  if (!email || !EMAIL_REGEX.test(email)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address.' })
  }

  const user = await User.findOne({ email })
  if (user) {
    const rawToken = crypto.randomBytes(32).toString('hex')
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex')
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000)

    await User.findByIdAndUpdate(user._id, {
      $set: {
        resetPasswordTokenHash: tokenHash,
        resetPasswordExpiresAt: expiresAt,
      },
    })

    const clientUrl = process.env.CLIENT_ORIGIN?.split(',')[0]?.trim() || 'http://localhost:5173'
    const resetUrl = `${clientUrl}/login?resetToken=${rawToken}`
    await sendEmail({ to: user.email, ...passwordResetEmail(user, resetUrl) })
  }

  return res.status(200).json({
    success: true,
    message: 'If an account exists for this email, password reset instructions have been sent.',
  })
})

/**
 * POST /api/auth/reset-password
 * Validates single-use reset token, updates password, and revokes old JWTs.
 */
export const resetPassword = asyncHandler(async (req, res) => {
  const rawToken = String(req.body.token || '').trim()
  const newPassword = String(req.body.newPassword || '')

  if (!rawToken || !newPassword) {
    return res.status(400).json({ success: false, message: 'Reset token and new password are required.' })
  }
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({
      success: false,
      message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    })
  }
  if (exceedsBcryptPasswordLimit(newPassword)) {
    return res.status(400).json({
      success: false,
      message: `Password must not exceed ${MAX_BCRYPT_PASSWORD_BYTES} UTF-8 bytes.`,
    })
  }

  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex')
  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select('+passwordHash +tokenVersion +resetPasswordTokenHash +resetPasswordExpiresAt')

  if (!user) {
    return res.status(400).json({
      success: false,
      message: 'Password reset token is invalid or has expired.',
    })
  }

  await user.setPassword(newPassword)
  user.tokenVersion = (user.tokenVersion ?? 0) + 1
  user.resetPasswordTokenHash = undefined
  user.resetPasswordExpiresAt = undefined
  await user.save()

  return res.status(200).json({
    success: true,
    message: 'Password has been reset successfully. Please sign in.',
  })
})
