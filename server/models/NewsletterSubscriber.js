import mongoose from 'mongoose'

const newsletterSubscriberSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address.'],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    unsubscribeTokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    managementEmailSentAt: {
      type: Date,
      default: null,
      select: false,
    },
  },
  { timestamps: true }
)

export default mongoose.model('NewsletterSubscriber', newsletterSubscriberSchema)
