import crypto from 'node:crypto'
import Notification from '../models/Notification.js'
import NewsletterSubscriber from '../models/NewsletterSubscriber.js'
import Product from '../models/Product.js'
import { sendEmail } from '../utils/emailService.js'
import {
  welcomeEmail,
  newsletterWelcomeEmail,
  newsletterManagementEmail,
  orderConfirmationEmail,
  paymentSuccessEmail,
  paymentFailedEmail,
  refundUpdateEmail,
  orderStatusUpdateEmail,
  adminNewOrderEmail,
} from '../utils/emailTemplates.js'

function createUnsubscribeToken() {
  const token = crypto.randomBytes(32).toString('hex')
  return {
    token,
    hash: crypto.createHash('sha256').update(token).digest('hex'),
  }
}

async function reactivateNewsletterSubscriber(subscriber, unsubscribeTokenHash) {
  return NewsletterSubscriber.findOneAndUpdate(
    { _id: subscriber._id, isActive: false },
    {
      $set: { isActive: true, unsubscribeTokenHash },
      $unset: { managementEmailSentAt: 1 },
    },
    { new: true }
  )
}

export async function subscribeToNewsletter(email) {
  let subscriber = await NewsletterSubscriber.findOne({ email })
  if (subscriber?.isActive) return { alreadySubscribed: true }

  const unsubscribeToken = createUnsubscribeToken()

  if (subscriber) {
    subscriber = await reactivateNewsletterSubscriber(subscriber, unsubscribeToken.hash)
    if (!subscriber) return { alreadySubscribed: true }
  } else {
    try {
      subscriber = await NewsletterSubscriber.create({
        email,
        isActive: true,
        unsubscribeTokenHash: unsubscribeToken.hash,
      })
    } catch (err) {
      if (err.code !== 11000) throw err

      subscriber = await NewsletterSubscriber.findOne({ email })
      if (!subscriber) throw err
      if (subscriber.isActive) return { alreadySubscribed: true }

      subscriber = await reactivateNewsletterSubscriber(subscriber, unsubscribeToken.hash)
      if (!subscriber) return { alreadySubscribed: true }
    }
  }

  const emailResult = await sendEmail({
    to: email,
    ...newsletterWelcomeEmail(unsubscribeToken.token),
  })
  if (emailResult.ok) {
    await NewsletterSubscriber.updateOne(
      { _id: subscriber._id, unsubscribeTokenHash: unsubscribeToken.hash },
      { $set: { managementEmailSentAt: new Date() } }
    )
  }
  return { alreadySubscribed: false, emailSent: emailResult.ok }
}

export async function requestNewsletterManagementLink(email) {
  const subscriber = await NewsletterSubscriber.findOne({ email, isActive: true })
    .select('+unsubscribeTokenHash +managementEmailSentAt')
    .lean()
  if (!subscriber) return

  const cooldownUntil = new Date(Date.now() - 5 * 60 * 1000)
  const token = createUnsubscribeToken()
  const eligibleFilter = {
    _id: subscriber._id,
    isActive: true,
    $or: [
      { managementEmailSentAt: null },
      { managementEmailSentAt: { $exists: false } },
      { managementEmailSentAt: { $lte: cooldownUntil } },
    ],
  }
  const claimed = await NewsletterSubscriber.findOneAndUpdate(
    eligibleFilter,
    {
      $set: {
        unsubscribeTokenHash: token.hash,
        managementEmailSentAt: new Date(),
      },
    },
    { new: true }
  )
  if (!claimed) return

  const emailResult = await sendEmail({
    to: email,
    ...newsletterManagementEmail(token.token),
  })
  if (!emailResult.ok) {
    const rollback = { $set: { unsubscribeTokenHash: subscriber.unsubscribeTokenHash } }
    if (subscriber.managementEmailSentAt) {
      rollback.$set.managementEmailSentAt = subscriber.managementEmailSentAt
    } else {
      rollback.$unset = { managementEmailSentAt: 1 }
    }
    await NewsletterSubscriber.updateOne(
      { _id: subscriber._id, unsubscribeTokenHash: token.hash },
      rollback
    )
  }
}

export async function unsubscribeFromNewsletter(token) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
  const subscriber = await NewsletterSubscriber.findOneAndUpdate(
    { unsubscribeTokenHash: tokenHash, isActive: true },
    { $set: { isActive: false } },
    { new: true }
  )
  if (subscriber) return true

  return Boolean(await NewsletterSubscriber.findOne({ unsubscribeTokenHash: tokenHash }).select('_id'))
}

async function createNotificationSafe(payload) {
  try {
    if (payload.eventKey) {
      const existing = await Notification.findOne({
        recipientRole: payload.recipientRole || 'user',
        recipient: payload.recipient || null,
        eventKey: payload.eventKey,
      }).lean()
      if (existing) return existing
    }
    return await Notification.create(payload)
  } catch (err) {
    if (err.code === 11000) return null
    console.error('Notification creation error:', err.message)
    return null
  }
}

export async function notifyNewCustomer(user) {
  const email = welcomeEmail(user)
  await Promise.allSettled([
    sendEmail({ to: user.email, ...email }),
    createNotificationSafe({
      recipientRole: 'admin',
      type: 'new_customer',
      title: 'New Client Registration',
      message: `${user.fullName} joined Select Dresses.`,
      link: '/admin',
      eventKey: `new_customer:${user._id}`,
    }),
  ])
}

export async function notifyOrderPlaced(order) {
  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL?.trim()
  const custEmail = order.shippingAddress?.email
  const tasks = [
    createNotificationSafe({
      recipient: order.user,
      recipientRole: 'user',
      type: 'order_placed',
      title: `Order ${order.orderNumber} Placed`,
      message: `Your order of ₹${Number(order.total).toLocaleString('en-IN')} has been received.`,
      link: `/orders/${order._id}`,
      eventKey: `order_placed:user:${order._id}`,
    }),
    createNotificationSafe({
      recipientRole: 'admin',
      type: 'order_placed',
      title: `New Order ${order.orderNumber}`,
      message: `${order.shippingAddress?.fullName || 'Client'} placed an order for ₹${Number(order.total).toLocaleString('en-IN')}.`,
      link: '/admin',
      eventKey: `order_placed:admin:${order._id}`,
    }),
  ]

  if (custEmail) {
    tasks.push(sendEmail({ to: custEmail, ...orderConfirmationEmail(order) }))
  }
  if (adminEmail) {
    tasks.push(sendEmail({ to: adminEmail, ...adminNewOrderEmail(order) }))
  }

  // Check low/out-of-stock alerts for ordered items
  try {
    const productIds = (order.items || []).map((i) => i.product)
    if (productIds.length > 0) {
      const products = await Product.find({ _id: { $in: productIds } })
      for (const p of products) {
        if (p.stock === 0) {
          tasks.push(
            createNotificationSafe({
              recipientRole: 'admin',
              type: 'out_of_stock',
              title: `Out of Stock: ${p.name}`,
              message: `${p.sku} has reached 0 units in stock.`,
              link: '/admin',
              eventKey: `oos:${p._id}:${order._id}`,
            })
          )
        } else if (p.stock <= 10) {
          tasks.push(
            createNotificationSafe({
              recipientRole: 'admin',
              type: 'low_stock',
              title: `Low Stock: ${p.name}`,
              message: `Only ${p.stock} unit(s) remaining for ${p.sku}.`,
              link: '/admin',
              eventKey: `low_stock:${p._id}:${p.stock}`,
            })
          )
        }
      }
    }
  } catch {
    // ignore alert lookup errors
  }

  await Promise.allSettled(tasks)
}

export async function notifyPaymentVerified(order, payment) {
  const custEmail = order.shippingAddress?.email
  const payKey = payment.razorpayPaymentId || payment._id
  const tasks = [
    createNotificationSafe({
      recipient: order.user,
      recipientRole: 'user',
      type: 'payment_success',
      title: `Payment Confirmed (${order.orderNumber})`,
      message: `Your payment of ₹${Number(order.total).toLocaleString('en-IN')} was verified.`,
      link: `/orders/${order._id}`,
      eventKey: `pay_ok:user:${payKey}`,
    }),
    createNotificationSafe({
      recipientRole: 'admin',
      type: 'payment_success',
      title: `Payment Received (${order.orderNumber})`,
      message: `₹${Number(order.total).toLocaleString('en-IN')} verified via ${payment.paymentMethod || order.paymentMethod}.`,
      link: '/admin',
      eventKey: `pay_ok:admin:${payKey}`,
    }),
  ]

  if (custEmail) {
    tasks.push(sendEmail({ to: custEmail, ...paymentSuccessEmail(order, payment) }))
  }

  await Promise.allSettled(tasks)
}

export async function notifyPaymentFailed(order, reason, payment) {
  const custEmail = order.shippingAddress?.email
  const tasks = [
    createNotificationSafe({
      recipient: order.user,
      recipientRole: 'user',
      type: 'payment_failed',
      title: `Payment Incomplete (${order.orderNumber})`,
      message: reason || 'Payment failed or was cancelled. You can retry anytime.',
      link: `/orders/${order._id}`,
      ...(payment?._id ? { eventKey: `pay_failed:user:${payment._id}` } : {}),
    }),
  ]

  if (custEmail) {
    tasks.push(sendEmail({ to: custEmail, ...paymentFailedEmail(order, reason) }))
  }

  await Promise.allSettled(tasks)
}

export async function notifyOrderStatusChanged(order) {
  const typeMap = {
    Confirmed: 'order_confirmed',
    Shipped: 'order_shipped',
    Delivered: 'order_delivered',
    Cancelled: 'order_cancelled',
  }
  const type = typeMap[order.status] || 'system'
  const custEmail = order.shippingAddress?.email

  const tasks = [
    createNotificationSafe({
      recipient: order.user,
      recipientRole: 'user',
      type,
      title: `Order ${order.orderNumber}: ${order.status}`,
      message: `Your order status is now ${order.status}.`,
      link: `/orders/${order._id}`,
      eventKey: `status:${order._id}:${order.status}`,
    }),
  ]

  if (custEmail) {
    tasks.push(sendEmail({ to: custEmail, ...orderStatusUpdateEmail(order) }))
  }

  await Promise.allSettled(tasks)
}

export async function notifyRefundUpdate(order, statusLabel) {
  const tasks = [
    createNotificationSafe({
      recipient: order.user,
      recipientRole: 'user',
      type: 'refund_update',
      title: `Refund Update (${order.orderNumber})`,
      message: `Your refund status is now ${statusLabel}.`,
      link: `/orders/${order._id}`,
      eventKey: `refund:${order._id}:${statusLabel}`,
    }),
  ]

  const custEmail = order.shippingAddress?.email
  if (custEmail) {
    tasks.push(sendEmail({ to: custEmail, ...refundUpdateEmail(order, statusLabel) }))
  }

  await Promise.allSettled(tasks)
}
