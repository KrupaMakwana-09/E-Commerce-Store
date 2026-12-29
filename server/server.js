import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import helmet from 'helmet'
import morgan from 'morgan'
import { rateLimit } from 'express-rate-limit'
import { connectDB, disconnectDB, getDbStatus } from './config/db.js'
import { notFound, errorHandler } from './middleware/errorHandler.js'
import productRoutes from './routes/productRoutes.js'
import authRoutes from './routes/authRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import cartRoutes from './routes/cartRoutes.js'
import wishlistRoutes from './routes/wishlistRoutes.js'
import couponRoutes from './routes/couponRoutes.js'
import addressRoutes from './routes/addressRoutes.js'
import checkoutRoutes from './routes/checkoutRoutes.js'
import paymentRoutes from './routes/paymentRoutes.js'
import uploadRoutes from './routes/uploadRoutes.js'
import adminAnalyticsRoutes from './routes/adminAnalyticsRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'

dotenv.config()

const app = express()
const isProduction = process.env.NODE_ENV === 'production'

// Security & logging middleware
app.use(helmet())

const configuredOrigins = (process.env.CLIENT_ORIGIN || (isProduction ? '' : 'http://localhost:5173'))
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)
if (isProduction && configuredOrigins.length === 0) {
  throw new Error('CLIENT_ORIGIN must contain the HTTPS storefront origin in production.')
}

const allowedOrigins = configuredOrigins.map((origin) => {
  let parsed
  try {
    parsed = new URL(origin)
  } catch {
    throw new Error(`Invalid CLIENT_ORIGIN value: ${origin}`)
  }
  if (
    parsed.origin !== origin.replace(/\/+$/, '') ||
    (isProduction && (parsed.protocol !== 'https:' || /localhost|127\.0\.0\.1/i.test(parsed.hostname)))
  ) {
    throw new Error(`CLIENT_ORIGIN must be an origin${isProduction ? ' using HTTPS' : ''}: ${origin}`)
  }
  return parsed.origin
})

const proxyHops = process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) : 0
if (!Number.isInteger(proxyHops) || proxyHops < 0 || proxyHops > 5) {
  throw new Error('TRUST_PROXY must be an integer from 0 to 5.')
}
if (proxyHops > 0) app.set('trust proxy', proxyHops)

const rateLimitResponse = {
  success: false,
  message: 'Too many requests. Please wait a little and try again.',
}
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isProduction ? 300 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitResponse,
})
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitResponse,
})
const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitResponse,
})
const recoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitResponse,
})
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitResponse,
})
const newsletterLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitResponse,
})
const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitResponse,
})

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }
      const error = new Error('Origin is not allowed by the CORS policy.')
      error.statusCode = 403
      return callback(error)
    },
    credentials: true,
  })
)

app.use('/api', apiLimiter)
app.use('/api/auth/login', loginLimiter)
app.use('/api/auth/register', registrationLimiter)
app.use('/api/auth/signup', registrationLimiter)
app.use('/api/auth/forgot-password', recoveryLimiter)
app.use('/api/auth/reset-password', recoveryLimiter)
app.use('/api/notifications/contact', contactLimiter)
app.use('/api/notifications/newsletter', newsletterLimiter)
app.use('/api/payments', paymentLimiter)

app.use(
  express.json({
    limit: '256kb',
    verify: (req, _res, buf) => {
      if (req.originalUrl?.startsWith('/api/payments/webhook')) {
        req.rawBody = buf
      }
    },
  })
)
app.use(express.urlencoded({ extended: false, limit: '32kb' }))

if (!isProduction) {
  app.use(morgan('dev'))
}

// Health check endpoint (includes live MongoDB Atlas status)
app.get('/api/health', (_req, res) => {
  const db = getDbStatus()
  const isHealthy = db.readyState === 1

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    service: 'Select Dresses API',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: {
      status: db.state,
      name: db.name,
    },
  })
})

// API routes
app.use('/api/products', productRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/cart', cartRoutes)
app.use('/api/wishlist', wishlistRoutes)
app.use('/api/coupons', couponRoutes)
app.use('/api/addresses', addressRoutes)
app.use('/api/checkout', checkoutRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/uploads', uploadRoutes)
app.use('/api/admin/analytics', adminAnalyticsRoutes)
app.use('/api/notifications', notificationRoutes)

// Error handling
app.use(notFound)
app.use(errorHandler)

const PORT = Number(process.env.PORT) || 5000
let server

async function startServer() {
  try {
    await connectDB()
    server = app.listen(PORT, () => {
      console.log(`Select Dresses API listening on http://localhost:${PORT}`)
      console.log(`Health check: http://localhost:${PORT}/api/health`)
    })
  } catch (err) {
    console.error('Server startup failed:', err.message)
    process.exit(1)
  }
}

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`)
  if (server) {
    server.close(async () => {
      await disconnectDB()
      console.log('Server and MongoDB connection closed.')
      process.exit(0)
    })
  } else {
    await disconnectDB()
    process.exit(0)
  }
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

startServer()
