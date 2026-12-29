import { Router } from 'express'
import {
  getCheckout,
  validateCheckout,
  placeOrder,
} from '../controllers/checkoutController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = Router()

router.use(protect)

router.get('/', getCheckout)
router.post('/validate', validateCheckout)
router.post('/place-order', placeOrder)

export default router
