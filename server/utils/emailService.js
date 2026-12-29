import nodemailer from 'nodemailer'

let customTransporter = null
let cachedTransporter = null

export function setEmailTransporter(transporter) {
  customTransporter = transporter
}

function getTransporter() {
  if (customTransporter) return customTransporter
  if (cachedTransporter) return cachedTransporter

  const host = process.env.EMAIL_HOST?.trim()
  const port = Number(process.env.EMAIL_PORT) || 587
  const user = process.env.EMAIL_USER?.trim()
  const pass = process.env.EMAIL_PASS?.trim()

  if (!host || !user || !pass) {
    return null
  }

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  })
  return cachedTransporter
}

/**
 * Fault-tolerant email sender: logs failures instead of throwing so
 * transactional emails never abort successful orders or payments.
 */
export async function sendEmail({ to, subject, html }) {
  if (!to || !subject || !html) {
    return { ok: false, skipped: true, reason: 'Missing email parameters.' }
  }

  const transporter = getTransporter()
  if (!transporter) {
    return { ok: false, skipped: true, reason: 'SMTP credentials not configured.' }
  }

  const from = process.env.EMAIL_FROM?.trim() || 'Select Dresses <no-reply@selectdresses.com>'

  try {
    const info = await transporter.sendMail({ from, to, subject, html })
    return { ok: true, messageId: info.messageId }
  } catch (err) {
    console.error(`Email send failed (${subject}):`, err.message)
    return { ok: false, error: err.message }
  }
}
