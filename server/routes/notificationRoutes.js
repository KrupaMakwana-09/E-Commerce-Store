import { Router } from 'express'
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  submitContactInquiry,
} from '../controllers/notificationController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = Router()

router.post('/contact', submitContactInquiry)

router.use(protect)

router.get('/', getNotifications)
router.get('/unread-count', getUnreadCount)
router.patch('/read-all', markAllAsRead)
router.patch('/:id/read', markAsRead)

export default router
