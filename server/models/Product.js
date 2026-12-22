import mongoose from 'mongoose'

const productSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    collection: { type: String, enum: ['women', 'kids'], required: true },
    category: { type: String, enum: ['western', 'ethnic', 'girls', 'boys', 'festive'], required: true },
    subCategory: { type: String, required: true },
    ageGroup: { type: String },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, min: 0 },
    badge: { type: String },
    isNewArrival: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    isOffer: { type: Boolean, default: false },
    stock: { type: Number, default: 0, min: 0 },
    sizes: [{ type: String }],
    colors: [{ name: String, hex: String }],
    image: { type: String, required: true },
    gallery: [{ type: String }],
    description: { type: String, required: true },
    fabric: { type: String },
    care: { type: String },
    fit: { type: String },
    occasion: { type: String },
  },
  { timestamps: true }
)

export default mongoose.model('Product', productSchema)
