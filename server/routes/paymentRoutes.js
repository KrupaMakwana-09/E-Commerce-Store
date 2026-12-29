import { Router } from 'express'
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
  recordPaymentFailure,
  getPaymentsByOrder,
  handleWebhook,
  initiateRefund,
} from '../controllers/paymentController.js'
import { protect, requireAdmin } from '../middleware/authMiddleware.js'

const router = Router()

// Razorpay signed webhook (public endpoint verified by HMAC SHA256 signature)
router.post('/webhook', handleWebhook)

// Authenticated user payment flows
router.post('/create-order', protect, createRazorpayOrder)
router.post('/verify', protect, verifyRazorpayPayment)
router.post('/failure', protect, recordPaymentFailure)
router.get('/:orderId', protect, getPaymentsByOrder)

// Admin refund initiation
router.post('/:orderId/refund', protect, requireAdmin, initiateRefund)

export default router
