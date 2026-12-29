import User from '../models/User.js'
import { extractBearerToken, verifyToken } from '../utils/jwt.js'
import { asyncHandler } from './errorHandler.js'

/**
 * Verifies the Bearer JWT, checks that the user still exists, and ensures
 * the token's `tv` (tokenVersion) matches the database (supports instant
 * server-side revocation on logout and password change).
 */
export const protect = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req)

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please sign in.',
    })
  }

  let payload
  try {
    payload = verifyToken(token)
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        code: 'TOKEN_EXPIRED',
        message: 'Authentication token has expired. Please sign in again.',
      })
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        code: 'TOKEN_INVALID',
        message: 'Invalid authentication token.',
      })
    }
    throw err
  }

  const user = await User.findById(payload.sub).select('+tokenVersion')
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Account associated with this token no longer exists.',
    })
  }

  if ((user.tokenVersion ?? 0) !== (payload.tv ?? 0)) {
    return res.status(401).json({
      success: false,
      code: 'TOKEN_REVOKED',
      message: 'Your session has been invalidated. Please sign in again.',
    })
  }

  req.user = user
  next()
})

/**
 * Restricts route access to users whose role is in `allowedRoles`.
 */
export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      })
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not have permission to perform this action.',
      })
    }

    next()
  }
}

export const requireAdmin = authorize('admin')
