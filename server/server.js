/**
 * Select Dresses — Express + MongoDB Starter Server (Blueprint)
 * -------------------------------------------------------------
 * This starter is scaffolded for future backend integration.
 * It is NOT started automatically by the frontend demo preview.
 * To run later:
 *   cd server && npm init -y && npm install express mongoose cors dotenv bcryptjs jsonwebtoken
 *   cp .env.example .env && node server.js
 */
import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import productRoutes from './routes/productRoutes.js'
import authRoutes from './routes/authRoutes.js'
import orderRoutes from './routes/orderRoutes.js'

dotenv.config()

const app = express()
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }))
app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'Select Dresses API Blueprint' })
})

app.use('/api/products', productRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/orders', orderRoutes)

const PORT = process.env.PORT || 5000
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB')
    app.listen(PORT, () => console.log(`Select Dresses API listening on port ${PORT}`))
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message)
    process.exit(1)
  })
