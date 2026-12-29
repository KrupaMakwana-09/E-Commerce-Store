import mongoose from 'mongoose'

export const NOTIFICATION_TYPES = [
  'order_placed',
  'payment_success',
  'payment_failed',
  'order_confirmed',
  'order_shipped',
  'order_delivered',
  'order_cancelled',
  'refund_update',
  'new_customer',
  'low_stock',
  'out_of_stock',
  'system',
]

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    recipientRole: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
      index: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    link: {
      type: String,
      trim: true,
      default: '',
    },
    eventKey: {
      type: String,
      trim: true,
      default: undefined,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
)

notificationSchema.index(
  { recipientRole: 1, recipient: 1, eventKey: 1 },
  { unique: true, partialFilterExpression: { eventKey: { $type: 'string' } } }
)

export default mongoose.model('Notification', notificationSchema)
