import { Router } from 'express'
import {
  getOverviewAnalytics,
  getSalesAnalytics,
  getOrderAnalytics,
  getProductAnalytics,
  getCustomerAnalytics,
  getInventoryAnalytics,
} from '../controllers/adminAnalyticsController.js'
import { protect, requireAdmin } from '../middleware/authMiddleware.js'

const router = Router()

router.use(protect, requireAdmin)

router.get('/overview', getOverviewAnalytics)
router.get('/sales', getSalesAnalytics)
router.get('/orders', getOrderAnalytics)
router.get('/products', getProductAnalytics)
router.get('/customers', getCustomerAnalytics)
router.get('/inventory', getInventoryAnalytics)

export default router
