import { Router } from 'express'
import Order from '../models/Order.js'

const router = Router()

router.get('/', async (_req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 })
  res.json(orders)
})

router.post('/', async (req, res) => {
  const orderNumber = `SD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
  const created = await Order.create({ ...req.body, orderNumber })
  res.status(201).json(created)
})

router.patch('/:id/status', async (req, res) => {
  const updated = await Order.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    { new: true }
  )
  res.json(updated)
})

export default router
