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
import { seedAdminUser, seedProducts } from '../seed/adminSeed.js'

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

test('customer role is the default and safe profiles never expose credentials', () => {
  const customer = new User({
    fullName: 'Default Customer',
    email: 'default.customer@example.com',
    phone: '+91 98000 12345',
  })
  const safeCustomer = customer.toSafeJSON()

  assert.equal(customer.role, 'user')
  assert.equal(Object.hasOwn(safeCustomer, 'passwordHash'), false)
  assert.equal(Object.hasOwn(safeCustomer, 'password'), false)
  assert.equal(Object.hasOwn(safeCustomer, 'resetPasswordTokenHash'), false)
  assert.equal(Object.hasOwn(safeCustomer, 'tokenVersion'), false)
})

test('admin seeding never promotes a customer or resets an existing admin password', async () => {
  const env = {
    ADMIN_EMAIL: 'admin@example.com',
    ADMIN_PASSWORD: 'test-admin-password',
  }
  const customer = { role: 'user', setPasswordCalls: 0, saveCalls: 0 }
  class ExistingCustomerModel {
    static async findOne() {
      return customer
    }

    async setPassword() {
      customer.setPasswordCalls += 1
    }

    async save() {
      customer.saveCalls += 1
    }
  }

  await assert.rejects(
    () => seedAdminUser(ExistingCustomerModel, env),
    /will not change existing account roles or passwords/
  )
  assert.equal(customer.role, 'user')
  assert.equal(customer.setPasswordCalls, 0)
  assert.equal(customer.saveCalls, 0)

  const admin = { role: 'admin', setPasswordCalls: 0, saveCalls: 0 }
  class ExistingAdminModel {
    static async findOne() {
      return admin
    }

    async setPassword() {
      admin.setPasswordCalls += 1
    }

    async save() {
      admin.saveCalls += 1
    }
  }

  await seedAdminUser(ExistingAdminModel, env)
  assert.equal(admin.setPasswordCalls, 0)
  assert.equal(admin.saveCalls, 0)
})

test('new admin seeding rejects weak passwords before persisting an account', async () => {
  let saved = false
  class NewAdminModel {
    static async findOne() {
      return null
    }

    async setPassword() {}

    async save() {
      saved = true
    }
  }

  await assert.rejects(
    () => seedAdminUser(NewAdminModel, {
      ADMIN_EMAIL: 'admin@example.com',
      ADMIN_PASSWORD: 'short-pass',
    }),
    /at least 12 characters/
  )
  assert.equal(saved, false)
})

test('product seeding backfills only missing slugs and uses insert-only upserts', async () => {
  const calls = []
  const product = {
    sku: 'SD-TEST-1',
    name: 'Existing Custom Product',
    price: 1234,
  }
  const productModel = {
    async updateOne(filter, update, options) {
      calls.push({ filter, update, options })
      if (update.$setOnInsert) return { upsertedCount: 1 }
      return { matchedCount: 1 }
    },
  }

  const inserted = await seedProducts(productModel, [product])
  assert.equal(inserted, 1)
  assert.deepEqual(calls[0].update, { $set: { slug: 'existing-custom-product' } })
  assert.deepEqual(calls[1].update, {
    $setOnInsert: { ...product, slug: 'existing-custom-product' },
  })
  assert.equal(calls[1].options.upsert, true)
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
