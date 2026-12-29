import multer from 'multer'

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
]

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB
export const MAX_IMAGES_PER_UPLOAD = 6

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: MAX_IMAGES_PER_UPLOAD,
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      const err = new Error('Only JPEG, PNG, WEBP, and AVIF image files are allowed.')
      err.statusCode = 400
      return cb(err)
    }
    return cb(null, true)
  },
})

export function uploadProductImages(req, res, next) {
  upload.array('images', MAX_IMAGES_PER_UPLOAD)(req, res, (err) => {
    if (!err) return next()
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'Each image must be 5 MB or smaller.',
        })
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        return res.status(400).json({
          success: false,
          message: `You can upload at most ${MAX_IMAGES_PER_UPLOAD} images at once.`,
        })
      }
      return res.status(400).json({ success: false, message: err.message })
    }
    return res.status(err.statusCode || 400).json({
      success: false,
      message: err.message || 'Invalid image upload.',
    })
  })
}
