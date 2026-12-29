export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

export function notFound(req, res, _next) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.path}`,
  })
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)

  let statusCode = err.statusCode || (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500)
  let message = err.message || 'Internal server error'

  if (err.type === 'entity.parse.failed') {
    statusCode = 400
    message = 'Request body contains invalid JSON.'
  }
  if (err.type === 'entity.too.large') {
    statusCode = 413
    message = 'Request body is too large.'
  }

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400
    message = `Invalid ${err.path}.`
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    statusCode = 409
    const field = Object.keys(err.keyValue || {})[0] || 'field'
    message = `A record with this ${field} already exists.`
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ')
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401
    message = 'Invalid authentication token.'
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401
    message = 'Authentication token has expired.'
  }

  if (statusCode >= 500) {
    console.error('API request failed:', {
      name: err.name || 'Error',
      method: req.method,
      path: req.path,
      statusCode,
    })
    if (process.env.NODE_ENV === 'production') {
      message = 'An unexpected error occurred. Please try again later.'
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV !== 'production' ? { stack: err.stack } : {}),
  })
}
