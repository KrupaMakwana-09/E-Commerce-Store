import mongoose from 'mongoose'

export const PAYMENT_STATUSES = [
  'Created',
  'Pending',
  'Paid',
  'Failed',
  'Refund Pending',
  'Refunded',
]

const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    razorpayOrderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
    },
    razorpaySignature: {
      type: String,
      select: false,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true,
    },
    paymentMethod: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'Created',
      index: true,
    },
    failureReason: {
      type: String,
      trim: true,
      default: '',
    },
    refundId: {
      type: String,
      trim: true,
      sparse: true,
    },
    refundStatus: {
      type: String,
      enum: ['None', 'Pending', 'Processed', 'Failed'],
      default: 'None',
    },
    refundAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    processedWebhookEvents: [{ type: String }],
    verifiedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
)

paymentSchema.index({ order: 1, status: 1 })

export default mongoose.model('Payment', paymentSchema)
