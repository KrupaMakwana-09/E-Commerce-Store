import Notification from '../models/Notification.js'
import Product from '../models/Product.js'
import { sendEmail } from '../utils/emailService.js'
import {
  welcomeEmail,
  orderConfirmationEmail,
  paymentSuccessEmail,
  paymentFailedEmail,
  orderStatusUpdateEmail,
  adminNewOrderEmail,
} from '../utils/emailTemplates.js'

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

export async function notifyPaymentFailed(order, reason) {
  const custEmail = order.shippingAddress?.email
  const tasks = [
    createNotificationSafe({
      recipient: order.user,
      recipientRole: 'user',
      type: 'payment_failed',
      title: `Payment Incomplete (${order.orderNumber})`,
      message: reason || 'Payment failed or was cancelled. You can retry anytime.',
      link: `/orders/${order._id}`,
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
  await createNotificationSafe({
    recipient: order.user,
    recipientRole: 'user',
    type: 'refund_update',
    title: `Refund Update (${order.orderNumber})`,
    message: `Your refund status is now ${statusLabel}.`,
    link: `/orders/${order._id}`,
    eventKey: `refund:${order._id}:${statusLabel}`,
  })
}
