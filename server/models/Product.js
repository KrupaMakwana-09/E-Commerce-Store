import mongoose from 'mongoose'

export const ALLOWED_CATEGORIES = [
  'western',
  'ethnic',
  'girls',
  'boys',
  'festive',
  "Women's Western Wear",
  "Women's Ethnic Wear",
  'Kids Wear (1-12 years)',
  'Kids Wear (1–12 years)',
]

export const ALLOWED_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL']

export function slugifyText(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, trim: true, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
)

const productSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: [true, 'SKU is required.'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, 'Product name is required.'],
      trim: true,
      minlength: [2, 'Product name must be at least 2 characters.'],
      maxlength: [160, 'Product name must be 160 characters or fewer.'],
    },
    slug: {
      type: String,
      required: [true, 'Product slug is required.'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required.'],
      trim: true,
    },
    collection: {
      type: String,
      enum: ['women', 'kids'],
      default: 'women',
    },
    category: {
      type: String,
      enum: {
        values: ALLOWED_CATEGORIES,
        message: 'Unsupported product category.',
      },
      required: [true, 'Product category is required.'],
      trim: true,
    },
    subCategory: {
      type: String,
      required: [true, 'Product subcategory is required.'],
      trim: true,
    },
    brand: {
      type: String,
      default: 'Select Dresses',
      trim: true,
    },
    ageGroup: { type: String, trim: true },
    price: {
      type: Number,
      required: [true, 'Product price is required.'],
      min: [0, 'Price cannot be negative.'],
    },
    discountPrice: {
      type: Number,
      min: [0, 'Discount price cannot be negative.'],
      default: null,
      validate: {
        validator(val) {
          if (val === null || val === undefined) return true
          return val <= this.price
        },
        message: 'Discount price cannot exceed regular price.',
      },
    },
    originalPrice: {
      type: Number,
      min: [0, 'Original price cannot be negative.'],
    },
    stock: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Stock quantity cannot be negative.'],
    },
    image: {
      type: String,
      required: [true, 'Primary product image is required.'],
      trim: true,
    },
    images: [{ type: String, trim: true }],
    gallery: [{ type: String, trim: true }],
    imageAssets: [
      {
        url: { type: String, required: true, trim: true },
        publicId: { type: String, required: true, trim: true },
        isMain: { type: Boolean, default: false },
      },
    ],
    sizes: [{ type: String, trim: true }],
    colors: [{ name: { type: String, trim: true }, hex: { type: String, trim: true } }],
    badge: { type: String, trim: true },
    isFeatured: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    isOffer: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    reviews: [reviewSchema],
    fabric: { type: String, trim: true },
    care: { type: String, trim: true },
    fit: { type: String, trim: true },
    occasion: { type: String, trim: true },
  },
  { timestamps: true }
)

productSchema.pre('validate', function syncProductFields() {
  if (!this.slug && this.name) {
    this.slug = slugifyText(this.name)
  } else if (this.slug) {
    this.slug = slugifyText(this.slug)
  }

  if (this.imageAssets && this.imageAssets.length > 0) {
    const mainAsset = this.imageAssets.find((a) => a.isMain) || this.imageAssets[0]
    if (!this.image) this.image = mainAsset.url
    if (!this.images || this.images.length === 0) {
      this.images = this.imageAssets.map((a) => a.url)
    }
  }
  if ((!this.images || this.images.length === 0) && this.image) {
    this.images = [this.image]
  }
  if (!this.image && this.images && this.images.length > 0) {
    this.image = this.images[0]
  }
  if ((!this.gallery || this.gallery.length === 0) && this.images && this.images.length > 0) {
    this.gallery = [...this.images]
  }
})

productSchema.index({ name: 'text', description: 'text', subCategory: 'text', brand: 'text' })
productSchema.index({ isActive: 1, category: 1, price: 1 })
productSchema.index({ isFeatured: 1, isNewArrival: 1, createdAt: -1 })

export default mongoose.model('Product', productSchema)
