function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function formatInr(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`
}

function buildEmailLayout({ eyebrow, title, bodyHtml, ctaText, ctaUrl }) {
  const supportEmail = process.env.ADMIN_NOTIFICATION_EMAIL || 'atelier@selectdresses.com'
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#FAF8F5;font-family:Georgia,'Times New Roman',serif;color:#121211;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#FAF8F5;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#FFFFFF;border:1px solid #E4DDD2;">
          <tr>
            <td style="background:#121211;padding:28px 32px;text-align:center;">
              <p style="margin:0;font-size:22px;letter-spacing:0.28em;color:#FAF8F5;text-transform:uppercase;">SELECT DRESSES</p>
              <p style="margin:6px 0 0;font-size:10px;letter-spacing:0.24em;color:#D8C39E;text-transform:uppercase;">Luxury Women's &amp; Kids Atelier</p>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 32px;">
              <p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:10px;letter-spacing:0.26em;text-transform:uppercase;color:#9A7C45;">${escapeHtml(eyebrow)}</p>
              <h1 style="margin:0 0 20px;font-size:28px;font-weight:400;color:#121211;">${escapeHtml(title)}</h1>
              <div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.65;color:#32302C;">
                ${bodyHtml}
              </div>
              ${
                ctaText && ctaUrl
                  ? `<p style="margin:28px 0 0;"><a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:14px 28px;background:#121211;color:#FAF8F5;text-decoration:none;font-family:Arial,sans-serif;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;">${escapeHtml(ctaText)}</a></p>`
                  : ''
              }
            </td>
          </tr>
          <tr>
            <td style="background:#F3EFE9;padding:20px 32px;border-top:1px solid #E4DDD2;font-family:Arial,sans-serif;font-size:11px;color:#756F66;text-align:center;">
              Need assistance? Contact <a href="mailto:${escapeHtml(supportEmail)}" style="color:#9A7C45;">${escapeHtml(supportEmail)}</a><br/>
              &copy; ${new Date().getFullYear()} Select Dresses. All rights reserved.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

function buildItemsTable(order) {
  const rows = (order.items || [])
    .map(
      (i) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #E4DDD2;">
          <strong>${escapeHtml(i.name)}</strong><br/>
          <span style="font-size:12px;color:#756F66;">Size ${escapeHtml(i.size)} · ${escapeHtml(i.color)} · Qty ${i.quantity}</span>
        </td>
        <td align="right" style="padding:10px 0;border-bottom:1px solid #E4DDD2;">${formatInr(i.itemSubtotal ?? (i.unitPrice || i.price) * i.quantity)}</td>
      </tr>`
    )
    .join('')
  return `<table width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;border-top:1px solid #E4DDD2;">${rows}
    <tr><td style="padding:12px 0;font-weight:bold;">Total</td><td align="right" style="padding:12px 0;font-weight:bold;">${formatInr(order.total)}</td></tr>
  </table>`
}

export function welcomeEmail(user) {
  const clientUrl = process.env.CLIENT_ORIGIN?.split(',')[0]?.trim() || 'http://localhost:5173'
  return {
    subject: 'Welcome to Select Dresses',
    html: buildEmailLayout({
      eyebrow: 'Private Client Welcome',
      title: `Welcome, ${user.fullName}`,
      bodyHtml: `<p>Thank you for joining the Select Dresses Atelier Circle. Explore curated Western &amp; Ethnic couture for women and heirloom occasionwear for kids.</p>`,
      ctaText: 'Explore Collections',
      ctaUrl: `${clientUrl}/women`,
    }),
  }
}

export function newsletterWelcomeEmail(unsubscribeToken) {
  const clientUrl = process.env.CLIENT_ORIGIN?.split(',')[0]?.trim() || 'http://localhost:5173'
  const unsubscribeUrl = `${clientUrl}/private-list?token=${encodeURIComponent(unsubscribeToken)}`
  return {
    subject: 'Welcome to the Select Dresses Private List',
    html: buildEmailLayout({
      eyebrow: 'The Private List',
      title: 'You are on the list',
      bodyHtml: `<p>Thank you for subscribing. We will share early invitations to limited capsule releases, festive lookbooks, and private atelier privileges.</p>
        <p>To leave the Private List, <a href="${escapeHtml(unsubscribeUrl)}" style="color:#9A7C45;">manage your subscription here</a>.</p>`,
      ctaText: 'Explore Collections',
      ctaUrl: `${clientUrl}/women`,
    }),
  }
}

export function newsletterManagementEmail(unsubscribeToken) {
  const clientUrl = process.env.CLIENT_ORIGIN?.split(',')[0]?.trim() || 'http://localhost:5173'
  return {
    subject: 'Manage your Select Dresses Private List subscription',
    html: buildEmailLayout({
      eyebrow: 'Subscription Management',
      title: 'Manage your Private List subscription',
      bodyHtml: `<p>We received a request for a secure link to manage your Private List subscription. Use the button below to review and confirm your choice.</p>
        <p>If you did not request this link, you can ignore this email.</p>`,
      ctaText: 'Manage Subscription',
      ctaUrl: `${clientUrl}/private-list?token=${encodeURIComponent(unsubscribeToken)}`,
    }),
  }
}

export function orderConfirmationEmail(order) {
  const clientUrl = process.env.CLIENT_ORIGIN?.split(',')[0]?.trim() || 'http://localhost:5173'
  return {
    subject: `Order Confirmed — ${order.orderNumber}`,
    html: buildEmailLayout({
      eyebrow: 'Order Confirmation',
      title: `Thank you for your order (${order.orderNumber})`,
      bodyHtml: `<p>Hi ${escapeHtml(order.shippingAddress?.fullName || 'Client')}, we have received your order.</p>
        <p><strong>Payment:</strong> ${escapeHtml(order.paymentMethod?.toUpperCase())} (${escapeHtml(order.paymentStatus)})</p>
        ${buildItemsTable(order)}`,
      ctaText: 'Track Your Order',
      ctaUrl: `${clientUrl}/orders/${order._id}`,
    }),
  }
}

export function paymentSuccessEmail(order, payment) {
  const clientUrl = process.env.CLIENT_ORIGIN?.split(',')[0]?.trim() || 'http://localhost:5173'
  return {
    subject: `Payment Received — ${order.orderNumber}`,
    html: buildEmailLayout({
      eyebrow: 'Payment Verified',
      title: `Payment of ${formatInr(order.total)} Confirmed`,
      bodyHtml: `<p>Your payment for order <strong>${escapeHtml(order.orderNumber)}</strong> has been verified.</p>
        <p><strong>Transaction ID:</strong> ${escapeHtml(payment.razorpayPaymentId)}<br/>
        <strong>Method:</strong> ${escapeHtml((payment.paymentMethod || order.paymentMethod || '').toUpperCase())}</p>`,
      ctaText: 'View Order Details',
      ctaUrl: `${clientUrl}/orders/${order._id}`,
    }),
  }
}

export function paymentFailedEmail(order, reason) {
  const clientUrl = process.env.CLIENT_ORIGIN?.split(',')[0]?.trim() || 'http://localhost:5173'
  return {
    subject: `Payment Incomplete — ${order.orderNumber}`,
    html: buildEmailLayout({
      eyebrow: 'Payment Notice',
      title: `Payment could not be completed`,
      bodyHtml: `<p>Your payment for order <strong>${escapeHtml(order.orderNumber)}</strong> was not completed.</p>
        <p><strong>Details:</strong> ${escapeHtml(reason || 'Transaction was declined or cancelled.')}</p>
        <p>You can retry payment anytime from your Order Details page.</p>`,
      ctaText: 'Retry Payment',
      ctaUrl: `${clientUrl}/orders/${order._id}`,
    }),
  }
}

export function refundUpdateEmail(order, statusLabel) {
  const clientUrl = process.env.CLIENT_ORIGIN?.split(',')[0]?.trim() || 'http://localhost:5173'
  return {
    subject: `Refund Update — ${order.orderNumber}`,
    html: buildEmailLayout({
      eyebrow: 'Refund Update',
      title: `Your refund is ${statusLabel}`,
      bodyHtml: `<p>The refund for order <strong>${escapeHtml(order.orderNumber)}</strong> is now <strong>${escapeHtml(statusLabel)}</strong>.</p>`,
      ctaText: 'View Order Details',
      ctaUrl: `${clientUrl}/orders/${order._id}`,
    }),
  }
}

export function orderStatusUpdateEmail(order) {
  const clientUrl = process.env.CLIENT_ORIGIN?.split(',')[0]?.trim() || 'http://localhost:5173'
  const statusTitles = {
    Confirmed: 'Your Order is Confirmed',
    Processing: 'Your Order is Being Prepared',
    Shipped: 'Your Order Has Shipped',
    'Out for Delivery': 'Out for Delivery Today',
    Delivered: 'Your Order Has Been Delivered',
    Cancelled: 'Your Order Was Cancelled',
  }
  return {
    subject: `Order ${order.orderNumber} — ${order.status}`,
    html: buildEmailLayout({
      eyebrow: 'Fulfillment Update',
      title: statusTitles[order.status] || `Status: ${order.status}`,
      bodyHtml: `<p>Order <strong>${escapeHtml(order.orderNumber)}</strong> is now <strong>${escapeHtml(order.status)}</strong>.</p>
        ${order.cancellationReason ? `<p><strong>Reason:</strong> ${escapeHtml(order.cancellationReason)}</p>` : ''}
        ${buildItemsTable(order)}`,
      ctaText: 'View Order Timeline',
      ctaUrl: `${clientUrl}/orders/${order._id}`,
    }),
  }
}

export function passwordResetEmail(user, resetUrl) {
  return {
    subject: 'Select Dresses — Password Reset Request',
    html: buildEmailLayout({
      eyebrow: 'Account Security',
      title: 'Reset Your Password',
      bodyHtml: `<p>Hi ${escapeHtml(user.fullName)}, we received a request to reset your password. This link expires in 15 minutes and can only be used once.</p>
        <p>If you did not request this, you can safely ignore this email.</p>`,
      ctaText: 'Reset Password',
      ctaUrl: resetUrl,
    }),
  }
}

export function adminNewOrderEmail(order) {
  const clientUrl = process.env.CLIENT_ORIGIN?.split(',')[0]?.trim() || 'http://localhost:5173'
  return {
    subject: `[Admin] New Order ${order.orderNumber} — ${formatInr(order.total)}`,
    html: buildEmailLayout({
      eyebrow: 'Admin Order Alert',
      title: `New Order ${order.orderNumber}`,
      bodyHtml: `<p><strong>Client:</strong> ${escapeHtml(order.shippingAddress?.fullName)} (${escapeHtml(order.shippingAddress?.email)})<br/>
        <strong>Payment:</strong> ${escapeHtml(order.paymentMethod?.toUpperCase())} · ${escapeHtml(order.paymentStatus)}</p>
        ${buildItemsTable(order)}`,
      ctaText: 'Open Admin Dashboard',
      ctaUrl: `${clientUrl}/admin`,
    }),
  }
}

export function contactSupportEmail({ name, email, subject, message }) {
  return {
    subject: `[Client Support] ${subject || 'New Inquiry'}`,
    html: buildEmailLayout({
      eyebrow: 'Customer Support',
      title: subject || 'Client Inquiry',
      bodyHtml: `<p><strong>From:</strong> ${escapeHtml(name)} (${escapeHtml(email)})</p>
        <p>${escapeHtml(message).replace(/\n/g, '<br/>')}</p>`,
    }),
  }
}
