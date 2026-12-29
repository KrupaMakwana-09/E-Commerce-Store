import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import helmet from 'helmet'
import morgan from 'morgan'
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

// Security & logging middleware
app.use(helmet())

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server requests, curl, and Postman (no Origin header)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }
      return callback(new Error(`CORS policy blocked origin: ${origin}`))
    },
    credentials: true,
  })
)

app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buf) => {
      if (req.originalUrl?.startsWith('/api/payments/webhook')) {
        req.rawBody = buf
      }
    },
  })
)
app.use(express.urlencoded({ extended: true, limit: '1mb' }))

if (process.env.NODE_ENV !== 'production') {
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
