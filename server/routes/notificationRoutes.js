import { Router } from 'express'
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  submitContactInquiry,
  subscribeNewsletter,
  requestNewsletterManagement,
  unsubscribeNewsletter,
} from '../controllers/notificationController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = Router()

router.post('/contact', submitContactInquiry)
router.post('/newsletter', subscribeNewsletter)
router.post('/newsletter/manage', requestNewsletterManagement)
router.post('/newsletter/unsubscribe', unsubscribeNewsletter)

router.use(protect)

router.get('/', getNotifications)
router.get('/unread-count', getUnreadCount)
router.patch('/read-all', markAllAsRead)
router.patch('/:id/read', markAsRead)

export default router
