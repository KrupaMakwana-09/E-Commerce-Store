import mongoose from 'mongoose'

export const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
]

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true, trim: true },
    image: { type: String, required: true, trim: true },
    size: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    regularPrice: { type: Number, min: 0 },
    discountPrice: { type: Number, min: 0, default: null },
    itemSubtotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
)

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    timestamp: { type: Date, default: Date.now },
    note: { type: String, trim: true, default: '' },
  },
  { _id: false }
)

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    idempotencyKey: { type: String, trim: true },
    orderType: { type: String, enum: ['cart', 'buy_now'], default: 'cart' },
    items: { type: [orderItemSchema], required: true },
    shippingAddress: {
      fullName: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      addressLine1: { type: String, required: true, trim: true },
      addressLine2: { type: String, trim: true, default: '' },
      city: { type: String, required: true, trim: true },
      state: { type: String, trim: true, default: '' },
      postalCode: { type: String, required: true, trim: true },
      country: { type: String, default: 'India', trim: true },
      addressType: { type: String, enum: ['Home', 'Office', 'Other'], default: 'Home' },
    },
    subtotal: { type: Number, required: true, min: 0 },
    productDiscount: { type: Number, default: 0, min: 0 },
    couponCode: { type: String, trim: true, uppercase: true, default: null },
    couponDiscount: { type: Number, default: 0, min: 0 },
    shippingCharges: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: ['card', 'upi', 'cod'], required: true },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Paid', 'Failed', 'Refund Pending', 'Refunded'],
      default: 'Pending',
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'Pending',
      index: true,
    },
    statusHistory: [statusHistorySchema],
    cancellationReason: { type: String, trim: true, default: '' },
    cancelledAt: { type: Date, default: null },
    stockRestored: { type: Boolean, default: false },
    orderDate: { type: Date, default: Date.now },
  },
  { timestamps: true }
)

orderSchema.index(
  { user: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
)

export default mongoose.model('Order', orderSchema)
