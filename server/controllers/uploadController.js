import Product from '../models/Product.js'
import { uploadBufferToCloudinary, deleteFromCloudinary } from '../utils/cloudinary.js'
import { asyncHandler } from '../middleware/errorHandler.js'

const PRODUCT_FOLDER_PREFIX = 'select-dresses/products/'

/**
 * POST /api/uploads/products (Admin only)
 * Uploads 1..6 product images to Cloudinary and optionally attaches them to a Product.
 */
export const uploadImages = asyncHandler(async (req, res) => {
  const files = req.files || []
  if (files.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Please select at least one image file to upload.',
    })
  }

  const uploaded = []
  try {
    for (let i = 0; i < files.length; i += 1) {
      const asset = await uploadBufferToCloudinary(files[i].buffer, {
        folder: 'select-dresses/products',
      })
      uploaded.push({
        url: asset.url,
        publicId: asset.publicId,
        isMain: i === 0,
      })
    }
  } catch (err) {
    // Roll back any images already uploaded in this batch
    await Promise.allSettled(uploaded.map((img) => deleteFromCloudinary(img.publicId)))
    throw err
  }

  const { productId } = req.body || {}
  if (productId) {
    const product = await Product.findById(productId)
    if (!product) {
      await Promise.allSettled(uploaded.map((img) => deleteFromCloudinary(img.publicId)))
      return res.status(404).json({ success: false, message: 'Product not found.' })
    }

    const existingAssets = product.imageAssets || []
    const nextAssets = [
      ...existingAssets,
      ...uploaded.map((u, idx) => ({
        ...u,
        isMain: existingAssets.length === 0 && idx === 0,
      })),
    ]
    const urls = nextAssets.map((a) => a.url)
    await Product.findByIdAndUpdate(productId, {
      $set: {
        imageAssets: nextAssets,
        images: urls,
        gallery: urls,
        image: product.image || urls[0],
      },
    })
  }

  return res.status(201).json({
    success: true,
    message: `${uploaded.length} image(s) uploaded successfully.`,
    images: uploaded,
  })
})

/**
 * DELETE /api/uploads/products (Admin only)
 * Validates publicId ownership before deleting from Cloudinary and MongoDB.
 */
export const deleteImage = asyncHandler(async (req, res) => {
  const publicId = String(req.body?.publicId || req.query?.publicId || '').trim()
  const productId = req.body?.productId || req.query?.productId

  if (!publicId) {
    return res.status(400).json({ success: false, message: 'publicId is required.' })
  }

  if (!publicId.startsWith(PRODUCT_FOLDER_PREFIX)) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: invalid or unauthorized Cloudinary publicId.',
    })
  }

  if (productId) {
    const product = await Product.findById(productId)
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' })
    }
    const ownsAsset = (product.imageAssets || []).some((a) => a.publicId === publicId)
    if (!ownsAsset) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: image does not belong to the specified product.',
      })
    }

    const remainingAssets = (product.imageAssets || []).filter((a) => a.publicId !== publicId)
    const remainingUrls = remainingAssets.map((a) => a.url)
    await Product.findByIdAndUpdate(productId, {
      $set: {
        imageAssets: remainingAssets,
        images: remainingUrls,
        gallery: remainingUrls,
        ...(remainingUrls[0] ? { image: remainingUrls[0] } : {}),
      },
    })
  }

  await deleteFromCloudinary(publicId)

  return res.status(200).json({
    success: true,
    message: 'Image deleted successfully.',
    publicId,
  })
})
