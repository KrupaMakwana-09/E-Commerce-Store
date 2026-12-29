import Notification from '../models/Notification.js'
import { sendEmail } from '../utils/emailService.js'
import { contactSupportEmail } from '../utils/emailTemplates.js'
import {
  subscribeToNewsletter,
  requestNewsletterManagementLink,
  unsubscribeFromNewsletter,
} from '../services/notificationService.js'
import { asyncHandler } from '../middleware/errorHandler.js'

function getScopeFilter(req) {
  if (req.user.role === 'admin' && req.query.scope === 'admin') {
    return { recipientRole: 'admin' }
  }
  return { recipient: req.user._id, recipientRole: 'user' }
}

/**
 * GET /api/notifications (User/Admin)
 */
export const getNotifications = asyncHandler(async (req, res) => {
  const filter = getScopeFilter(req)
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20))

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(limit),
    Notification.countDocuments({ ...filter, isRead: false }),
  ])

  return res.status(200).json({
    success: true,
    notifications,
    unreadCount,
  })
})

/**
 * GET /api/notifications/unread-count (User/Admin)
 */
export const getUnreadCount = asyncHandler(async (req, res) => {
  const filter = getScopeFilter(req)
  const unreadCount = await Notification.countDocuments({ ...filter, isRead: false })
  return res.status(200).json({ success: true, unreadCount })
})

/**
 * PATCH /api/notifications/:id/read (User/Admin)
 */
export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findById(req.params.id)
  if (!notification) {
    return res.status(404).json({ success: false, message: 'Notification not found.' })
  }

  const isAdminAlert = notification.recipientRole === 'admin' && req.user.role === 'admin'
  const isOwner = notification.recipient && notification.recipient.toString() === req.user._id.toString()

  if (!isOwner && !isAdminAlert) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: cannot access another user notification.',
    })
  }

  const updated = await Notification.findByIdAndUpdate(
    notification._id,
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  )

  return res.status(200).json({ success: true, notification: updated })
})

/**
 * PATCH /api/notifications/read-all (User/Admin)
 */
export const markAllAsRead = asyncHandler(async (req, res) => {
  const filter = getScopeFilter(req)
  await Notification.updateMany(
    { ...filter, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  )
  return res.status(200).json({ success: true, message: 'All notifications marked as read.' })
})

/**
 * POST /api/notifications/contact (Public)
 */
export const submitContactInquiry = asyncHandler(async (req, res) => {
  const name = String(req.body?.name || '').trim()
  const email = String(req.body?.email || '').trim().toLowerCase()
  const subject = String(req.body?.subject || 'Client Support')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .trim()
  const message = String(req.body?.message || '').trim()

  if (
    name.length < 2 ||
    name.length > 120 ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    subject.length > 150 ||
    message.length < 10 ||
    message.length > 5000
  ) {
    return res.status(400).json({
      success: false,
      message: 'Enter a valid name, email, subject (up to 150 characters), and message (10–5000 characters).',
    })
  }

  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || process.env.EMAIL_USER?.trim()
  if (!adminEmail) {
    return res.status(503).json({
      success: false,
      message: 'Client Care email is not configured. Please try again later.',
    })
  }

  const result = await sendEmail({
    to: adminEmail,
    ...contactSupportEmail({ name, email, subject: subject || 'Client Support', message }),
  })
  if (!result.ok) {
    return res.status(502).json({
      success: false,
      message: 'Unable to send your inquiry right now. Please try again later.',
    })
  }

  return res.status(200).json({
    success: true,
    message: 'Your inquiry has been sent to Select Dresses Client Care.',
  })
})

/**
 * POST /api/notifications/newsletter (Public)
 */
export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address.',
    })
  }

  await subscribeToNewsletter(email)

  return res.status(200).json({
    success: true,
    message: 'You are subscribed to the Select Dresses Private List.',
  })
})

/**
 * POST /api/notifications/newsletter/manage (Public)
 */
export const requestNewsletterManagement = asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address.',
    })
  }

  await requestNewsletterManagementLink(email)

  return res.status(200).json({
    success: true,
    message: 'If this address is subscribed, a secure management link will be emailed shortly.',
  })
})

/**
 * POST /api/notifications/newsletter/unsubscribe (Public)
 */
export const unsubscribeNewsletter = asyncHandler(async (req, res) => {
  const token = String(req.body?.token || '').trim()
  if (!/^[a-f\d]{64}$/i.test(token)) {
    return res.status(400).json({
      success: false,
      message: 'A valid subscription management token is required.',
    })
  }

  const updated = await unsubscribeFromNewsletter(token)
  if (!updated) {
    return res.status(404).json({
      success: false,
      message: 'This management link is invalid. Request a new link to continue.',
    })
  }

  return res.status(200).json({
    success: true,
    message: 'Your Private List subscription has been cancelled.',
  })
})
