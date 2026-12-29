import crypto from 'node:crypto'
import Razorpay from 'razorpay'

let customClient = null

export function setRazorpayClient(client) {
  customClient = client
}

export function getRazorpayClient() {
  if (customClient) return customClient

  const keyId = process.env.RAZORPAY_KEY_ID?.trim()
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim()

  if (!keyId || !keySecret) {
    const err = new Error(
      'Razorpay credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured in server/.env.'
    )
    err.statusCode = 500
    throw err
  }

  return new Razorpay({ key_id: keyId, key_secret: keySecret })
}

export function verifyPaymentSignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim()
  if (!secret || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex')

  const expectedBuf = Buffer.from(expected, 'utf8')
  const actualBuf = Buffer.from(String(razorpaySignature), 'utf8')
  if (expectedBuf.length !== actualBuf.length) return false

  return crypto.timingSafeEqual(expectedBuf, actualBuf)
}

export function verifyWebhookSignature({ rawBody, signature }) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim()
  if (!webhookSecret || !rawBody || !signature) {
    return false
  }

  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex')

  const expectedBuf = Buffer.from(expected, 'utf8')
  const actualBuf = Buffer.from(String(signature), 'utf8')
  if (expectedBuf.length !== actualBuf.length) return false

  return crypto.timingSafeEqual(expectedBuf, actualBuf)
}
