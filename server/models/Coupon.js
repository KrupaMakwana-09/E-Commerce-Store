import mongoose from 'mongoose'

const couponUsageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    count: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
)

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Coupon code is required.'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    discountType: {
      type: String,
      enum: {
        values: ['percentage', 'fixed'],
        message: 'Discount type must be percentage or fixed.',
      },
      required: [true, 'Discount type is required.'],
    },
    discountValue: {
      type: Number,
      required: [true, 'Discount value is required.'],
      min: [0, 'Discount value cannot be negative.'],
      validate: {
        validator(val) {
          if (this.discountType === 'percentage') return val <= 100
          return true
        },
        message: 'Percentage discount cannot exceed 100%.',
      },
    },
    minOrderAmount: {
      type: Number,
      default: 0,
      min: [0, 'Minimum order amount cannot be negative.'],
    },
    maxDiscountAmount: {
      type: Number,
      default: null,
      min: [0, 'Maximum discount amount cannot be negative.'],
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    expiryDate: {
      type: Date,
      required: [true, 'Expiry date is required.'],
    },
    usageLimit: {
      type: Number,
      default: null,
      min: [1, 'Usage limit must be at least 1.'],
    },
    usageLimitPerUser: {
      type: Number,
      default: 1,
      min: [1, 'Per-user usage limit must be at least 1.'],
    },
    usedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    userUsage: [couponUsageSchema],
    applicableCategories: [{ type: String, trim: true }],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
)

couponSchema.index({ isActive: 1, expiryDate: 1 })

export default mongoose.model('Coupon', couponSchema)
