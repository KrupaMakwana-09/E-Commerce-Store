import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import test from 'node:test'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import User from '../models/User.js'
import NewsletterSubscriber from '../models/NewsletterSubscriber.js'
import { validateShippingAddress } from '../utils/orderHelpers.js'
import { evaluateCoupon } from '../utils/pricing.js'
import { signToken, verifyToken } from '../utils/jwt.js'
import { verifyPaymentSignature, verifyWebhookSignature } from '../utils/razorpay.js'
import { requireAdmin } from '../middleware/authMiddleware.js'

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode
      return this
    },
    json(body) {
      this.body = body
      return this
    },
  }
}

test('user passwords are bcrypt-hashed and never included in the safe profile', async () => {
  const user = new User({
    fullName: 'Test Client',
    email: 'client@example.com',
    phone: '+91 98000 12345',
    role: 'user',
  })

  await user.setPassword('test-password-123')
  assert.notEqual(user.passwordHash, 'test-password-123')
  assert.equal(await user.comparePassword('test-password-123'), true)
  assert.equal(await user.comparePassword('wrong-password'), false)
  assert.equal(Object.hasOwn(user.toSafeJSON(), 'passwordHash'), false)
  await assert.rejects(() => user.setPassword('x'.repeat(73)), /72 UTF-8 bytes/)
})

test('JWTs require a strong secret and verify only HS256 signatures', () => {
  const previousSecret = process.env.JWT_SECRET
  process.env.JWT_SECRET = 'test-secret-with-more-than-32-characters'

  try {
    const user = { _id: new mongoose.Types.ObjectId(), role: 'user', tokenVersion: 3 }
    const token = signToken(user)
    const claims = verifyToken(token)
    assert.equal(claims.sub, user._id.toString())
    assert.equal(claims.tv, 3)

    const otherAlgorithmToken = jwt.sign(
      { sub: user._id.toString(), role: 'user', tv: 3 },
      process.env.JWT_SECRET,
      { algorithm: 'HS384' }
    )
    assert.throws(() => verifyToken(otherAlgorithmToken))
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = previousSecret
  }
})

test('admin authorization denies customers and allows only authenticated admins', () => {
  const customerResponse = createResponse()
  let customerNextCalled = false
  requireAdmin({ user: { role: 'user' } }, customerResponse, () => {
    customerNextCalled = true
  })
  assert.equal(customerResponse.statusCode, 403)
  assert.equal(customerResponse.body.success, false)
  assert.equal(customerNextCalled, false)

  const anonymousResponse = createResponse()
  requireAdmin({}, anonymousResponse, () => {})
  assert.equal(anonymousResponse.statusCode, 401)

  let adminNextCalled = false
  requireAdmin({ user: { role: 'admin' } }, createResponse(), () => {
    adminNextCalled = true
  })
  assert.equal(adminNextCalled, true)
})

test('Razorpay payment and webhook HMAC verification rejects tampered signatures', () => {
  const previousKeySecret = process.env.RAZORPAY_KEY_SECRET
  const previousWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET
  process.env.RAZORPAY_KEY_SECRET = 'test-payment-secret'
  process.env.RAZORPAY_WEBHOOK_SECRET = 'test-webhook-secret'

  try {
    const orderId = 'order_test'
    const paymentId = 'pay_test'
    const paymentSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex')
    assert.equal(
      verifyPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: paymentSignature,
      }),
      true
    )
    assert.equal(
      verifyPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: `${paymentSignature[0] === '0' ? '1' : '0'}${paymentSignature.slice(1)}`,
      }),
      false
    )

    const rawBody = Buffer.from('{"event":"payment.captured"}')
    const webhookSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex')
    assert.equal(verifyWebhookSignature({ rawBody, signature: webhookSignature }), true)
    assert.equal(verifyWebhookSignature({ rawBody: Buffer.from('{}'), signature: webhookSignature }), false)
  } finally {
    if (previousKeySecret === undefined) delete process.env.RAZORPAY_KEY_SECRET
    else process.env.RAZORPAY_KEY_SECRET = previousKeySecret
    if (previousWebhookSecret === undefined) delete process.env.RAZORPAY_WEBHOOK_SECRET
    else process.env.RAZORPAY_WEBHOOK_SECRET = previousWebhookSecret
  }
})

test('shipping address validation rejects malformed customer input', () => {
  assert.equal(
    validateShippingAddress({
      fullName: 'Select Client',
      email: 'client@example.com',
      phone: '+91 98000 12345',
      addressLine1: '12 Atelier Road',
      city: 'Mumbai',
      postalCode: '400001',
    }),
    null
  )
  assert.match(validateShippingAddress({ email: 'not-an-email' }), /fullName is required/)
})

test('coupon evaluation caps the discount at both its limit and eligible subtotal', () => {
  const result = evaluateCoupon({
    coupon: {
      code: 'SAVE',
      isActive: true,
      expiryDate: new Date(Date.now() + 60_000),
      discountType: 'percentage',
      discountValue: 50,
      maxDiscountAmount: 125,
      minOrderAmount: 0,
      usageLimit: null,
      usageLimitPerUser: null,
      applicableCategories: [],
      userUsage: [],
    },
    summary: { cartSubtotal: 1000, totalDiscount: 0, items: [] },
    userId: new mongoose.Types.ObjectId(),
  })
  assert.equal(result.ok, true)
  assert.equal(result.result.couponDiscount, 125)
})

test('newsletter addresses and unsubscribe credentials have unique protected schema fields', () => {
  assert.equal(NewsletterSubscriber.schema.path('email').options.unique, true)
  assert.equal(NewsletterSubscriber.schema.path('email').options.lowercase, true)
  assert.equal(NewsletterSubscriber.schema.path('unsubscribeTokenHash').options.unique, true)
  assert.equal(NewsletterSubscriber.schema.path('unsubscribeTokenHash').options.select, false)
})
