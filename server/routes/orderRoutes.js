import { Router } from 'express'
import {
  getOrders,
  getAdminOrders,
  getOrderById,
  cancelOrder,
  updateOrderStatus,
} from '../controllers/orderController.js'
import { placeOrder } from '../controllers/checkoutController.js'
import { protect, requireAdmin } from '../middleware/authMiddleware.js'

const router = Router()

router.use(protect)

// Admin all-orders route must precede /:id
router.get('/admin/all', requireAdmin, getAdminOrders)
router.get('/', getOrders)
router.post('/', placeOrder)
router.get('/:id', getOrderById)
router.patch('/:id/cancel', cancelOrder)
router.patch('/:id/status', requireAdmin, updateOrderStatus)

export default router
