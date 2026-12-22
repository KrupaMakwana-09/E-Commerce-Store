import { Router } from 'express'
import Product from '../models/Product.js'

const router = Router()

router.get('/', async (req, res) => {
  const { collection, category, search, offers, newArrivals } = req.query
  const filter = {}
  if (collection) filter.collection = collection
  if (category) filter.category = category
  if (offers === 'true') filter.isOffer = true
  if (newArrivals === 'true') filter.isNewArrival = true
  if (search) filter.name = { $regex: search, $options: 'i' }

  const products = await Product.find(filter).sort({ createdAt: -1 })
  res.json(products)
})

router.get('/:id', async (req, res) => {
  const product = await Product.findById(req.params.id)
  if (!product) return res.status(404).json({ message: 'Product not found' })
  res.json(product)
})

// Protect POST, PUT, DELETE with admin auth middleware in production
router.post('/', async (req, res) => {
  const created = await Product.create(req.body)
  res.status(201).json(created)
})

router.put('/:id', async (req, res) => {
  const updated = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true })
  res.json(updated)
})

router.delete('/:id', async (req, res) => {
  await Product.findByIdAndDelete(req.params.id)
  res.status(204).end()
})

export default router
